using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace WebDeckSetup
{
    internal sealed class HostForm : Form
    {
        private readonly Options _opt;
        private readonly UiBundle _bundle;
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private WebView2 _web;
        private bool _busy;
        private bool _closeAllowed;
        private string _openDeckExe;
        private bool _launchAfter;

        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();
        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

        public HostForm(Options opt, UiBundle bundle)
        {
            _opt = opt;
            _bundle = bundle;

            AutoScaleMode = AutoScaleMode.Dpi;
            AutoScaleDimensions = new SizeF(96F, 96F);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(1000, 690);
            BackColor = Color.FromArgb(12, 13, 16);
            Text = opt.Uninstall ? "Bitgaram WebDeck 삭제" : "Bitgaram WebDeck 설치";
            KeyPreview = true;
            try
            {
                string ico = Path.Combine(_bundle.WwwRoot, "assets", "icon.ico");
                if (File.Exists(ico)) Icon = new Icon(ico);
            }
            catch { }

            _web = new WebView2();
            _web.Dock = DockStyle.Fill;
            _web.DefaultBackgroundColor = Color.FromArgb(255, 12, 13, 16);
            Controls.Add(_web);

            Shown += async delegate { await InitWebViewAsync(); };
            KeyDown += delegate(object s, KeyEventArgs e)
            {
                if (e.KeyCode == Keys.Escape && !_busy) { _closeAllowed = true; Close(); }
            };
            FormClosing += delegate(object s, FormClosingEventArgs e)
            {
                if (_busy && !_closeAllowed) e.Cancel = true;
            };
        }

        protected override CreateParams CreateParams
        {
            get { CreateParams cp = base.CreateParams; cp.ClassStyle |= 0x20000; return cp; }
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try
            {
                int round = 2;
                DwmSetWindowAttribute(Handle, 33, ref round, 4);
                int border = 0x002B2622;
                DwmSetWindowAttribute(Handle, 34, ref border, 4);
            }
            catch { }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing && _web != null)
            {
                try { _web.Dispose(); } catch { }
                _web = null;
            }
            base.Dispose(disposing);
        }

        private async Task InitWebViewAsync()
        {
            try
            {
                string udf = Paths.WebViewDataDir();
                Directory.CreateDirectory(udf);
                string debugPort = Environment.GetEnvironmentVariable("WEBDECK_SETUP_DEBUG_PORT");
                CoreWebView2EnvironmentOptions envOptions = null;
                if (!string.IsNullOrEmpty(debugPort))
                {
                    envOptions = new CoreWebView2EnvironmentOptions("--remote-debugging-port=" + debugPort);
                }
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, udf, envOptions);
                await _web.EnsureCoreWebView2Async(env);
                CoreWebView2 core = _web.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.WebMessageReceived += OnWebMessage;
                core.SetVirtualHostNameToFolderMapping("webdeck.setup", _bundle.WwwRoot, CoreWebView2HostResourceAccessKind.Allow);
                core.Navigate("https://webdeck.setup/index.html");
            }
            catch (Exception ex)
            {
                try
                {
                    Directory.CreateDirectory(Paths.InstallerLocalDir());
                    File.AppendAllText(Path.Combine(Paths.InstallerLocalDir(), "setup-crash.log"),
                        DateTime.Now.ToString("s") + " webview init: " + ex + Environment.NewLine, Encoding.UTF8);
                }
                catch { }
                MessageBox.Show(
                    "설치 화면을 불러오지 못했습니다.\r\nWebView2 런타임이 설치되어 있는지 확인해 주세요.\r\n\r\n" + ex.Message,
                    "Bitgaram WebDeck", MessageBoxButtons.OK, MessageBoxIcon.Error);
                _closeAllowed = true;
                Close();
            }
        }

        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            Dictionary<string, object> msg;
            try { msg = _json.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson); }
            catch { return; }
            if (msg == null) return;
            string cmd = msg.ContainsKey("cmd") && msg["cmd"] != null ? msg["cmd"].ToString() : "";
            switch (cmd)
            {
                case "ready": SendInit(); break;
                case "drag": ReleaseCapture(); SendMessage(Handle, 0xA1, (IntPtr)2, IntPtr.Zero); break;
                case "minimize": WindowState = FormWindowState.Minimized; break;
                case "close": if (!_busy) { _closeAllowed = true; Close(); } break;
                case "install": StartInstall(msg); break;
                case "uninstall": StartUninstall(msg); break;
                case "launchOpenDeck": LaunchOpenDeck(); break;
            }
        }

        private static bool GetBool(Dictionary<string, object> msg, string key, bool fallback)
        {
            if (msg == null || !msg.ContainsKey(key) || msg[key] == null) return fallback;
            try { return Convert.ToBoolean(msg[key]); } catch { return fallback; }
        }

        private void SendInit()
        {
            _openDeckExe = OpenDeckLocator.FindExe();
            Dictionary<string, object> init = new Dictionary<string, object>();
            init["type"] = "init";
            init["mode"] = _opt.Uninstall ? "uninstall" : "install";
            init["version"] = Program.Version;
            init["installDir"] = string.IsNullOrEmpty(_opt.InstallDir) ? Paths.DefaultInstallDir() : Path.GetFullPath(_opt.InstallDir);
            init["openDeckFound"] = _openDeckExe != null;
            init["openDeckExe"] = _openDeckExe ?? "";
            Post(init);
        }

        private InstallProgress NewProgress()
        {
            InstallProgress p = new InstallProgress();
            p.Log = delegate(string line) { Dictionary<string, object> m = new Dictionary<string, object>(); m["type"] = "log"; m["line"] = line; Post(m); };
            p.Step = delegate(string id, string state, string detail) { Dictionary<string, object> m = new Dictionary<string, object>(); m["type"] = "step"; m["step"] = id; m["state"] = state; m["detail"] = detail ?? ""; Post(m); };
            p.Progress = delegate(double pct, string label) { Dictionary<string, object> m = new Dictionary<string, object>(); m["type"] = "progress"; m["percent"] = pct; m["label"] = label ?? ""; Post(m); };
            return p;
        }

        private void StartInstall(Dictionary<string, object> msg)
        {
            if (_busy) return;
            // OpenDeck auto-install is mandatory when missing (no UI toggle).
            // --skip-opendeck exists only for automated tests.
            bool launchAfter = GetBool(msg, "launchAfter", true);
            _launchAfter = launchAfter && !_opt.SkipLaunch;
            _busy = true;
            string payloadZip = _bundle.PayloadZip;
            InstallProgress p = NewProgress();

            Task.Run(delegate
            {
                try
                {
                    InstallResult res = InstallerEngine.Run(_opt, payloadZip, p);
                    _openDeckExe = res.OpenDeckExe;
                    bool launched = false;
                    if (_launchAfter && !string.IsNullOrEmpty(res.OpenDeckExe) && File.Exists(res.OpenDeckExe))
                    {
                        try { Process.Start(res.OpenDeckExe); launched = true; } catch { }
                    }
                    Dictionary<string, object> done = new Dictionary<string, object>();
                    done["type"] = "done"; done["mode"] = "install"; done["version"] = res.Version;
                    done["installDir"] = res.InstallDir; done["openDeckExe"] = res.OpenDeckExe ?? ""; done["launched"] = launched;
                    Post(done);
                }
                catch (Exception ex)
                {
                    Dictionary<string, object> err = new Dictionary<string, object>();
                    err["type"] = "error"; err["message"] = ex.Message; Post(err);
                }
                finally { _busy = false; }
            });
        }

        private void StartUninstall(Dictionary<string, object> msg)
        {
            if (_busy) return;
            _opt.RemoveSettings = GetBool(msg, "removeSettings", false);
            _busy = true;
            InstallProgress p = NewProgress();

            Task.Run(delegate
            {
                try
                {
                    UninstallResult res = UninstallerEngine.Run(_opt, p);
                    Dictionary<string, object> done = new Dictionary<string, object>();
                    done["type"] = "done"; done["mode"] = "uninstall";
                    done["removedSettings"] = res.RemovedSettings; done["installDir"] = res.RemovedDir ?? "";
                    Post(done);
                }
                catch (Exception ex)
                {
                    Dictionary<string, object> err = new Dictionary<string, object>();
                    err["type"] = "error"; err["message"] = ex.Message; Post(err);
                }
                finally { _busy = false; }
            });
        }

        private void LaunchOpenDeck()
        {
            if (!string.IsNullOrEmpty(_openDeckExe) && File.Exists(_openDeckExe))
            {
                try { Process.Start(_openDeckExe); } catch { }
            }
            Dictionary<string, object> m = new Dictionary<string, object>();
            m["type"] = "launched";
            Post(m);
        }

        private void Post(Dictionary<string, object> payload)
        {
            string json;
            try { json = _json.Serialize(payload); } catch { return; }
            try
            {
                if (IsDisposed || !IsHandleCreated) return;
                if (InvokeRequired) BeginInvoke((Action)(delegate { PostJson(json); }));
                else PostJson(json);
            }
            catch { }
        }

        private void PostJson(string json)
        {
            try
            {
                if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.PostWebMessageAsJson(json);
            }
            catch { }
        }
    }
}
