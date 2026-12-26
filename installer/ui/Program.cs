using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

namespace WebDeckSetup
{
    internal sealed class Options
    {
        public bool Silent;
        public bool Uninstall;
        public bool RemoveSettings;
        public bool SkipOpenDeck;
        public bool SkipLaunch;
        public bool NoRegister;
        public string InstallDir;
        public string LogFile;
    }

    internal static class Paths
    {
        public static string AppData() { return Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData); }
        public static string LocalAppData() { return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData); }
        public static string SettingsDir() { return Path.Combine(AppData(), "BitgaramWebDeck"); }
        public static string InstallerLocalDir() { return Path.Combine(LocalAppData(), "BitgaramWebDeck"); }
        public static string DefaultInstallDir() { return Path.Combine(AppData(), "opendeck", "plugins", "com.bitgaram.webdeck.sdPlugin"); }
        public static string UninstallerExe() { return Path.Combine(InstallerLocalDir(), "WebDeckUninstall.exe"); }
        public static string WebViewDataDir() { return Path.Combine(InstallerLocalDir(), "SetupWebView"); }
    }

    internal sealed class UiBundle
    {
        public string RootDir;
        public string WwwRoot;
        public string PayloadZip;

        public static UiBundle Extract()
        {
            string root = Path.Combine(Path.GetTempPath(), "WebDeckSetup-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(root);
            string payload = null;
            using (Stream res = Assembly.GetExecutingAssembly().GetManifestResourceStream("WebDeckSetup.ui.zip"))
            {
                if (res == null) throw new SetupException("설치 파일에 UI 데이터가 없습니다.");
                using (ZipArchive zip = new ZipArchive(res, ZipArchiveMode.Read))
                {
                    foreach (ZipArchiveEntry e in zip.Entries)
                    {
                        string rel = e.FullName.Replace('\\', '/').TrimStart('/');
                        if (rel.Length == 0 || rel.EndsWith("/")) continue;
                        string target = SafeTarget(root, rel);
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        using (Stream input = e.Open())
                        using (FileStream output = File.Create(target)) CopyStream(input, output);
                        if (string.Equals(rel, "payload.zip", StringComparison.OrdinalIgnoreCase)) payload = target;
                    }
                }
            }
            if (payload == null) throw new SetupException("설치 파일에 플러그인 데이터가 없습니다.");
            UiBundle b = new UiBundle();
            b.RootDir = root;
            b.WwwRoot = Path.Combine(root, "wwwroot");
            b.PayloadZip = payload;
            return b;
        }

        public static string ExtractPayloadOnly(out string rootDir)
        {
            rootDir = Path.Combine(Path.GetTempPath(), "WebDeckSetup-payload-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(rootDir);
            string payload = Path.Combine(rootDir, "payload.zip");
            using (Stream res = Assembly.GetExecutingAssembly().GetManifestResourceStream("WebDeckSetup.ui.zip"))
            {
                if (res == null) throw new SetupException("설치 파일에 플러그인 데이터가 없습니다.");
                using (ZipArchive zip = new ZipArchive(res, ZipArchiveMode.Read))
                {
                    ZipArchiveEntry entry = zip.GetEntry("payload.zip");
                    if (entry == null) throw new SetupException("설치 파일에 플러그인 데이터가 없습니다.");
                    using (Stream input = entry.Open())
                    using (FileStream output = File.Create(payload)) CopyStream(input, output);
                }
            }
            return payload;
        }

        public static string SafeTarget(string root, string rel)
        {
            string rootFull = Path.GetFullPath(root);
            string target = Path.GetFullPath(Path.Combine(root, rel.Replace('/', Path.DirectorySeparatorChar)));
            if (!target.StartsWith(rootFull + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                throw new SetupException("잘못된 압축 경로: " + rel);
            return target;
        }

        public static void CopyStream(Stream input, Stream output)
        {
            byte[] buf = new byte[81920];
            int read;
            while ((read = input.Read(buf, 0, buf.Length)) > 0) output.Write(buf, 0, read);
        }

        public static void TryDelete(string dir)
        {
            if (string.IsNullOrEmpty(dir)) return;
            for (int i = 0; i < 6; i++)
            {
                try { if (Directory.Exists(dir)) Directory.Delete(dir, true); return; }
                catch { System.Threading.Thread.Sleep(150); }
            }
        }
    }

    internal sealed class SetupException : Exception
    {
        public SetupException(string message) : base(message) { }
    }

    internal static class Program
    {
        public static string Version
        {
            get
            {
                Version v = Assembly.GetExecutingAssembly().GetName().Version;
                return v == null ? "1.0.0" : v.Major + "." + v.Minor + "." + v.Build;
            }
        }

        [STAThread]
        private static int Main(string[] args)
        {
            Options opt = ParseArgs(args);
            try { System.Net.ServicePointManager.SecurityProtocol = (System.Net.SecurityProtocolType)3072 | (System.Net.SecurityProtocolType)768; } catch { }
            if (opt.Silent) return SilentRunner.Run(opt);

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            UiBundle bundle = null;
            try
            {
                bundle = UiBundle.Extract();
                using (HostForm form = new HostForm(opt, bundle)) { Application.Run(form); }
                return 0;
            }
            catch (Exception ex)
            {
                try
                {
                    Directory.CreateDirectory(Paths.InstallerLocalDir());
                    File.AppendAllText(Path.Combine(Paths.InstallerLocalDir(), "setup-crash.log"),
                        DateTime.Now.ToString("s") + " " + ex + Environment.NewLine, Encoding.UTF8);
                }
                catch { }
                try { MessageBox.Show("설치 프로그램을 시작하지 못했습니다.\r\n\r\n" + ex.Message, "Bitgaram WebDeck", MessageBoxButtons.OK, MessageBoxIcon.Error); } catch { }
                return 1;
            }
            finally
            {
                if (bundle != null) UiBundle.TryDelete(bundle.RootDir);
            }
        }

        private static Options ParseArgs(string[] args)
        {
            Options opt = new Options();
            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i] ?? "";
                if (string.Equals(a, "--silent", StringComparison.OrdinalIgnoreCase)) opt.Silent = true;
                else if (string.Equals(a, "--uninstall", StringComparison.OrdinalIgnoreCase)) opt.Uninstall = true;
                else if (string.Equals(a, "--remove-settings", StringComparison.OrdinalIgnoreCase)) opt.RemoveSettings = true;
                else if (string.Equals(a, "--skip-opendeck", StringComparison.OrdinalIgnoreCase)) opt.SkipOpenDeck = true;
                else if (string.Equals(a, "--skip-launch", StringComparison.OrdinalIgnoreCase)) opt.SkipLaunch = true;
                else if (string.Equals(a, "--no-register", StringComparison.OrdinalIgnoreCase)) opt.NoRegister = true;
                else if (a.StartsWith("--dir=", StringComparison.OrdinalIgnoreCase)) opt.InstallDir = a.Substring(6);
                else if (string.Equals(a, "--dir", StringComparison.OrdinalIgnoreCase) && i + 1 < args.Length) opt.InstallDir = args[++i];
                else if (a.StartsWith("--log=", StringComparison.OrdinalIgnoreCase)) opt.LogFile = a.Substring(6);
                else if (string.Equals(a, "--log", StringComparison.OrdinalIgnoreCase) && i + 1 < args.Length) opt.LogFile = args[++i];
            }
            return opt;
        }
    }

    internal static class SilentRunner
    {
        public static int Run(Options opt)
        {
            string logPath = string.IsNullOrEmpty(opt.LogFile)
                ? Path.Combine(Paths.InstallerLocalDir(), opt.Uninstall ? "uninstall.log" : "install.log")
                : opt.LogFile;
            try { Directory.CreateDirectory(Path.GetDirectoryName(logPath)); } catch { }
            using (StreamWriter log = new StreamWriter(logPath, false, new UTF8Encoding(false)))
            {
                log.AutoFlush = true;
                InstallProgress p = new InstallProgress();
                p.Log = delegate(string line) { log.WriteLine(line); };
                p.Step = delegate(string id, string state, string detail)
                {
                    log.WriteLine("[" + id + "] " + state + (string.IsNullOrEmpty(detail) ? "" : ": " + detail));
                };
                p.Progress = delegate(double pct, string label)
                {
                    if (!string.IsNullOrEmpty(label)) log.WriteLine("[" + pct.ToString("0") + "%] " + label);
                };
                try
                {
                    if (opt.Uninstall)
                    {
                        UninstallResult r = UninstallerEngine.Run(opt, p);
                        log.WriteLine("RESULT: OK removed=" + r.RemovedDir + " settings=" + r.RemovedSettings);
                        return 0;
                    }
                    string tmpRoot;
                    string payload = UiBundle.ExtractPayloadOnly(out tmpRoot);
                    try
                    {
                        InstallResult res = InstallerEngine.Run(opt, payload, p);
                        log.WriteLine("RESULT: OK version=" + res.Version + " dir=" + res.InstallDir + " openDeck=" + (res.OpenDeckExe ?? "(none)"));
                        return 0;
                    }
                    finally { UiBundle.TryDelete(tmpRoot); }
                }
                catch (Exception ex)
                {
                    log.WriteLine("RESULT: ERROR " + ex.Message);
                    return 1;
                }
            }
        }
    }
}
