using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Microsoft.Win32;

namespace WebDeckSetup
{
    internal sealed class InstallProgress
    {
        public Action<string> Log = delegate { };
        public Action<string, string, string> Step = delegate { };
        public Action<double, string> Progress = delegate { };
    }

    internal sealed class InstallResult
    {
        public string Version;
        public string InstallDir;
        public string OpenDeckExe;
    }

    internal sealed class UninstallResult
    {
        public string RemovedDir;
        public bool RemovedSettings;
    }

    internal static class Fs
    {
        public static void TryDelete(string path)
        {
            try
            {
                if (Directory.Exists(path)) Directory.Delete(path, true);
                else if (File.Exists(path)) File.Delete(path);
            }
            catch { }
        }

        public static void DeleteDirectory(string path)
        {
            if (!Directory.Exists(path)) return;
            for (int i = 0; i < 6; i++)
            {
                try { Directory.Delete(path, true); return; }
                catch (IOException) { Thread.Sleep(250); }
                catch (UnauthorizedAccessException) { Thread.Sleep(250); }
            }
            Directory.Delete(path, true);
        }

        public static long DirectorySize(string dir)
        {
            long total = 0;
            try
            {
                foreach (string f in Directory.GetFiles(dir, "*", SearchOption.AllDirectories))
                {
                    try { total += new FileInfo(f).Length; } catch { }
                }
            }
            catch { }
            return total;
        }

        public static bool IsProcessRunning(string name)
        {
            try { return Process.GetProcessesByName(name).Length > 0; }
            catch { return false; }
        }

        public static bool OpenDeckBusy()
        {
            return IsProcessRunning("opendeck") || IsProcessRunning("OpenDeck") || IsProcessRunning("WebDeck");
        }

        public static string ReadManifestVersion(string installDir)
        {
            try
            {
                string text = File.ReadAllText(Path.Combine(installDir, "manifest.json"), Encoding.UTF8);
                Match m = Regex.Match(text, "\"Version\"\\s*:\\s*\"([^\"]+)\"", RegexOptions.IgnoreCase);
                if (m.Success) return m.Groups[1].Value;
            }
            catch { }
            return "0.0.0";
        }

        public static void ScheduleSelfDelete(string exePath)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del /f /q \"" + exePath + "\"");
                psi.CreateNoWindow = true; psi.UseShellExecute = false; psi.WindowStyle = ProcessWindowStyle.Hidden;
                Process.Start(psi);
            }
            catch { }
        }

        public static void ScheduleDirectoryDelete(string dir)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & rmdir /s /q \"" + dir + "\"");
                psi.CreateNoWindow = true; psi.UseShellExecute = false; psi.WindowStyle = ProcessWindowStyle.Hidden;
                Process.Start(psi);
            }
            catch { }
        }
    }

    internal static class Http
    {
        private static HttpClient Client(int timeoutSeconds)
        {
            HttpClient c = new HttpClient();
            c.Timeout = TimeSpan.FromSeconds(timeoutSeconds);
            c.DefaultRequestHeaders.UserAgent.ParseAdd("BitgaramWebDeckSetup/1.0");
            return c;
        }

        public static string GetString(string url, int timeoutSeconds)
        {
            using (HttpClient c = Client(timeoutSeconds)) return c.GetStringAsync(url).GetAwaiter().GetResult();
        }

        public static void DownloadFile(string url, string dest, Action<long, long> onProgress)
        {
            using (HttpClient c = Client(900))
            using (HttpResponseMessage resp = c.GetAsync(url, HttpCompletionOption.ResponseHeadersRead).GetAwaiter().GetResult())
            {
                resp.EnsureSuccessStatusCode();
                long total = resp.Content.Headers.ContentLength ?? -1;
                using (Stream input = resp.Content.ReadAsStreamAsync().GetAwaiter().GetResult())
                using (FileStream output = File.Create(dest))
                {
                    byte[] buf = new byte[81920];
                    long done = 0; int read; int lastPct = -1;
                    while ((read = input.Read(buf, 0, buf.Length)) > 0)
                    {
                        output.Write(buf, 0, read);
                        done += read;
                        if (onProgress != null)
                        {
                            if (total > 0)
                            {
                                int pct = (int)(done * 100 / total);
                                if (pct != lastPct) { lastPct = pct; onProgress(done, total); }
                            }
                            else onProgress(done, Math.Max(done, 1));
                        }
                    }
                }
            }
        }

        public static string Sha256File(string path)
        {
            using (SHA256 sha = SHA256.Create())
            using (FileStream fs = File.OpenRead(path))
            {
                byte[] hash = sha.ComputeHash(fs);
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < hash.Length; i++) sb.Append(hash[i].ToString("x2"));
                return sb.ToString();
            }
        }
    }

    internal static class Zips
    {
        public static void ExtractAll(Stream zipStream, string destDir, Action<long, long> progress)
        {
            string rootFull = Path.GetFullPath(destDir);
            using (ZipArchive zip = new ZipArchive(zipStream, ZipArchiveMode.Read))
            {
                long total = 0, done = 0;
                foreach (ZipArchiveEntry e in zip.Entries) total += e.Length;
                foreach (ZipArchiveEntry e in zip.Entries)
                {
                    string rel = e.FullName.Replace('\\', '/').TrimStart('/');
                    if (rel.Length == 0 || rel.EndsWith("/")) continue;
                    string target = Path.GetFullPath(Path.Combine(destDir, rel.Replace('/', Path.DirectorySeparatorChar)));
                    if (!target.StartsWith(rootFull + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                        throw new SetupException("잘못된 압축 경로: " + rel);
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    using (Stream input = e.Open())
                    using (FileStream output = File.Create(target)) UiBundle.CopyStream(input, output);
                    done += e.Length;
                    if (progress != null) progress(done, total);
                }
            }
        }

        public static int ExtractNamed(string zipPath, string destDir, string[] fileNames)
        {
            Directory.CreateDirectory(destDir);
            int found = 0;
            using (FileStream fs = File.OpenRead(zipPath))
            using (ZipArchive zip = new ZipArchive(fs, ZipArchiveMode.Read))
            {
                foreach (ZipArchiveEntry e in zip.Entries)
                {
                    bool wanted = false;
                    for (int i = 0; i < fileNames.Length; i++)
                        if (string.Equals(e.Name, fileNames[i], StringComparison.OrdinalIgnoreCase)) { wanted = true; break; }
                    if (!wanted) continue;
                    using (Stream input = e.Open())
                    using (FileStream output = File.Create(Path.Combine(destDir, e.Name))) UiBundle.CopyStream(input, output);
                    found++;
                }
            }
            return found;
        }
    }

    internal static class OpenDeckLocator
    {
        public static string FindExe()
        {
            List<string> candidates = new List<string>();
            string local = Paths.LocalAppData();
            candidates.Add(Path.Combine(local, "opendeck", "opendeck.exe"));
            candidates.Add(Path.Combine(local, "OpenDeck", "opendeck.exe"));
            candidates.Add(Path.Combine(local, "Programs", "opendeck", "opendeck.exe"));
            candidates.Add(Path.Combine(local, "Programs", "OpenDeck", "opendeck.exe"));
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            if (!string.IsNullOrEmpty(pf)) { candidates.Add(Path.Combine(pf, "OpenDeck", "opendeck.exe")); candidates.Add(Path.Combine(pf, "opendeck", "opendeck.exe")); }
            if (!string.IsNullOrEmpty(pf86)) { candidates.Add(Path.Combine(pf86, "OpenDeck", "opendeck.exe")); candidates.Add(Path.Combine(pf86, "opendeck", "opendeck.exe")); }
            foreach (string c in candidates) { try { if (File.Exists(c)) return c; } catch { } }
            string reg = FindInRegistry(RegistryHive.CurrentUser, RegistryView.Default);
            if (reg != null) return reg;
            reg = FindInRegistry(RegistryHive.LocalMachine, RegistryView.Registry64);
            if (reg != null) return reg;
            reg = FindInRegistry(RegistryHive.LocalMachine, RegistryView.Registry32);
            if (reg != null) return reg;
            return null;
        }

        private static string FindInRegistry(RegistryHive hive, RegistryView view)
        {
            try
            {
                using (RegistryKey baseKey = RegistryKey.OpenBaseKey(hive, view))
                using (RegistryKey uninstall = baseKey.OpenSubKey("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall"))
                {
                    if (uninstall == null) return null;
                    foreach (string sub in uninstall.GetSubKeyNames())
                    {
                        try
                        {
                            using (RegistryKey k = uninstall.OpenSubKey(sub))
                            {
                                if (k == null) continue;
                                object name = k.GetValue("DisplayName");
                                if (name == null || name.ToString().IndexOf("OpenDeck", StringComparison.OrdinalIgnoreCase) < 0) continue;
                                object loc = k.GetValue("InstallLocation");
                                if (loc != null && loc.ToString().Length > 0)
                                {
                                    string exe = Path.Combine(loc.ToString().Trim('"'), "opendeck.exe");
                                    if (File.Exists(exe)) return exe;
                                }
                                object icon = k.GetValue("DisplayIcon");
                                if (icon != null)
                                {
                                    string iconPath = icon.ToString();
                                    int comma = iconPath.IndexOf(',');
                                    if (comma > 0) iconPath = iconPath.Substring(0, comma);
                                    iconPath = iconPath.Trim().Trim('"');
                                    if (File.Exists(iconPath) && iconPath.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) return iconPath;
                                }
                            }
                        }
                        catch { }
                    }
                }
            }
            catch { }
            return null;
        }
    }

    internal static class InstallerEngine
    {
        public const string NodeIndexUrl = "https://nodejs.org/dist/index.json";
        public const string OpenDeckApiUrl = "https://api.github.com/repos/nekename/OpenDeck/releases/latest";
        public const string AdbUrl = "https://dl.google.com/android/repository/platform-tools-latest-windows.zip";
        public const string FallbackNode = "24.24.0";

        public static InstallResult Run(Options opt, string payloadZip, InstallProgress p)
        {
            string dest = string.IsNullOrEmpty(opt.InstallDir) ? Paths.DefaultInstallDir() : Path.GetFullPath(opt.InstallDir);
            p.Progress(0, "설치 준비 중");

            p.Step("prepare", "active", "OpenDeck 실행 여부를 확인하는 중");
            if (Fs.OpenDeckBusy()) throw new SetupException("OpenDeck이 실행 중입니다. 완전히 종료한 뒤 다시 설치해 주세요.");
            p.Log("설치 위치: " + dest);

            string temp = Path.Combine(Path.GetTempPath(), "WebDeckSetup-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(temp);
            try
            {
                p.Step("prepare", "active", "플러그인 파일을 복사하는 중");
                // Only replace the files this installer manages. Unrelated files in the folder
                // (for example a developer checkout that lives at the same path) are kept.
                Directory.CreateDirectory(dest);
                string[] managedDirs = new string[] { "web", "pi", "icons", "runtime" };
                for (int i = 0; i < managedDirs.Length; i++)
                {
                    string managed = Path.Combine(dest, managedDirs[i]);
                    try { if (Directory.Exists(managed)) Fs.DeleteDirectory(managed); }
                    catch (Exception ex) { throw new SetupException("기존 파일을 정리하지 못했습니다 (" + managedDirs[i] + "): " + ex.Message); }
                }
                using (FileStream fs = File.OpenRead(payloadZip))
                {
                    Zips.ExtractAll(fs, dest, delegate(long done, long total)
                    {
                        double pct = total > 0 ? 1 + 5.0 * done / total : 3;
                        p.Progress(Math.Min(6, pct), "플러그인 파일 복사 중");
                    });
                }
                p.Log("플러그인 파일 설치 완료: " + dest);
                p.Step("prepare", "done", "플러그인 파일 준비 완료");
                p.Progress(6, "플러그인 파일 준비 완료");

                p.Step("node", "active", "최신 Node.js LTS 버전을 확인하는 중");
                string nodeVersion = GetLatestNodeLts(p);
                string nodeZip = Path.Combine(temp, "node.zip");
                try { DownloadAndVerifyNode(nodeVersion, nodeZip, p); }
                catch (Exception ex)
                {
                    if (nodeVersion == FallbackNode) throw;
                    p.Log("최신 Node.js 다운로드 실패: " + ex.Message);
                    p.Log("Node.js v" + FallbackNode + " (LTS)로 다시 시도합니다.");
                    nodeVersion = FallbackNode;
                    DownloadAndVerifyNode(nodeVersion, nodeZip, p);
                }
                p.Step("node", "active", "Node.js 압축을 푸는 중");
                string nodeDir = Path.Combine(dest, "runtime", "win-x64");
                int extracted = Zips.ExtractNamed(nodeZip, nodeDir, new string[] { "node.exe", "LICENSE" });
                if (extracted < 2 || !File.Exists(Path.Combine(nodeDir, "node.exe")))
                    throw new SetupException("Node.js 압축 파일에서 node.exe를 찾지 못했습니다.");
                p.Log("Node.js 런타임 설치 완료: " + Path.Combine(nodeDir, "node.exe"));
                p.Step("node", "done", "Node.js v" + nodeVersion + " 준비 완료");
                p.Progress(46, "Node.js 준비 완료");

                p.Step("adb", "active", "최신 Android platform-tools(adb) 다운로드 중");
                try
                {
                    string adbZip = Path.Combine(temp, "adb.zip");
                    Http.DownloadFile(AdbUrl, adbZip, delegate(long done, long total)
                    {
                        p.Progress(46 + 12.0 * done / total, "Android adb 다운로드 중");
                    });
                    string adbDir = Path.Combine(dest, "runtime", "adb", "win-x64", "platform-tools");
                    int adbFiles = Zips.ExtractNamed(adbZip, adbDir, new string[] { "adb.exe", "AdbWinApi.dll", "AdbWinUsbApi.dll" });
                    if (adbFiles < 1) throw new SetupException("adb.exe를 찾지 못했습니다.");
                    p.Log("adb 설치 완료: " + adbDir);
                    p.Step("adb", "done", "Android adb 준비 완료");
                }
                catch (Exception ex)
                {
                    p.Log("adb를 설치하지 못했습니다 — USB 기능만 사용할 수 없습니다: " + ex.Message);
                    p.Step("adb", "skip", "adb 건너뜀 — USB 기능만 사용할 수 없음");
                }
                p.Progress(60, "adb 준비 완료");

                p.Step("opendeck", "active", "OpenDeck 설치 여부를 확인하는 중");
                string openDeckExe = OpenDeckLocator.FindExe();
                if (openDeckExe != null)
                {
                    p.Log("OpenDeck이 이미 설치되어 있습니다: " + openDeckExe);
                    p.Step("opendeck", "done", "이미 설치되어 있음");
                }
                else if (opt.SkipOpenDeck)
                {
                    p.Log("OpenDeck 자동 설치를 건너뜁니다. (테스트 옵션)");
                    p.Step("opendeck", "skip", "자동 설치 건너뜀");
                }
                else
                {
                    try
                    {
                        p.Step("opendeck", "active", "최신 OpenDeck 릴리스를 확인하는 중");
                        string api = Http.GetString(OpenDeckApiUrl, 30);
                        Match m = Regex.Match(api, "\"browser_download_url\"\\s*:\\s*\"([^\"]+?x64-setup\\.exe)\"", RegexOptions.IgnoreCase);
                        if (!m.Success)
                        {
                            p.Log("OpenDeck 자동 설치 파일을 찾지 못했습니다 — 건너뜁니다.");
                            p.Step("opendeck", "skip", "설치 파일을 찾지 못해 건너뜀");
                        }
                        else
                        {
                            string setup = Path.Combine(temp, "OpenDeck-Setup.exe");
                            p.Step("opendeck", "active", "OpenDeck 설치 프로그램 다운로드 중");
                            Http.DownloadFile(m.Groups[1].Value, setup, delegate(long done, long total)
                            {
                                p.Progress(60 + 18.0 * done / total, "OpenDeck 다운로드 중");
                            });
                            p.Step("opendeck", "active", "OpenDeck 자동 설치 중 (잠시만 기다려 주세요)");
                            ProcessStartInfo psi = new ProcessStartInfo(setup, "/S");
                            psi.UseShellExecute = false; psi.CreateNoWindow = true;
                            bool finished = false; int exitCode = -1;
                            using (Process proc = Process.Start(psi))
                            {
                                finished = proc.WaitForExit(180000);
                                if (finished) exitCode = proc.ExitCode;
                                else { try { proc.Kill(); } catch { } }
                            }
                            if (!finished)
                            {
                                p.Log("OpenDeck 설치가 제한 시간 안에 끝나지 않아 건너뜁니다.");
                                p.Step("opendeck", "skip", "설치 시간 초과 — 건너뜀");
                            }
                            else
                            {
                                p.Log("OpenDeck 설치 프로그램 종료 코드: " + exitCode);
                                openDeckExe = OpenDeckLocator.FindExe();
                                if (openDeckExe != null)
                                {
                                    p.Log("OpenDeck 설치 완료: " + openDeckExe);
                                    p.Step("opendeck", "done", "OpenDeck 자동 설치 완료");
                                }
                                else
                                {
                                    p.Log("OpenDeck 자동 설치를 확인하지 못했습니다 — 건너뜁니다.");
                                    p.Step("opendeck", "skip", "설치 확인 못 함 — 건너뜀");
                                }
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        p.Log("OpenDeck 자동 설치를 건너뜁니다: " + ex.Message);
                        p.Step("opendeck", "skip", "자동 설치 건너뜀");
                    }
                }
                p.Progress(84, "OpenDeck 준비 완료");

                p.Step("finish", "active", "설치를 확인하고 마무리하는 중");
                string[] required = new string[] { "plugin.bundle.js", "manifest.json", Path.Combine("runtime", "win-x64", "node.exe") };
                for (int i = 0; i < required.Length; i++)
                    if (!File.Exists(Path.Combine(dest, required[i]))) throw new SetupException("설치 확인 실패: " + required[i] + " 파일이 없습니다.");
                string version = Fs.ReadManifestVersion(dest);
                if (opt.NoRegister) p.Log("제거 정보 등록을 건너뜁니다.");
                else
                {
                    RegisterUninstall(dest, version);
                    p.Log("Windows 설정 > 앱에 'Bitgaram WebDeck' 제거 항목을 등록했습니다.");
                }
                p.Step("finish", "done", "설치 완료");
                p.Progress(100, "설치 완료!");

                InstallResult result = new InstallResult();
                result.Version = version;
                result.InstallDir = dest;
                result.OpenDeckExe = openDeckExe;
                return result;
            }
            finally { Fs.TryDelete(temp); }
        }

        private static void DownloadAndVerifyNode(string version, string nodeZip, InstallProgress p)
        {
            string nodeZipName = "node-v" + version + "-win-x64.zip";
            string nodeUrl = "https://nodejs.org/dist/v" + version + "/" + nodeZipName;
            p.Log("Node.js 버전: v" + version + " (LTS)");
            p.Step("node", "active", "Node.js v" + version + " 다운로드 중");
            Http.DownloadFile(nodeUrl, nodeZip, delegate(long done, long total)
            {
                p.Progress(6 + 34.0 * done / total, "Node.js v" + version + " 다운로드 중");
            });
            p.Step("node", "active", "Node.js 파일 검증 중");
            VerifyNodeChecksum(version, nodeZipName, nodeZip, p);
        }

        private static string GetLatestNodeLts(InstallProgress p)
        {
            try
            {
                string json = Http.GetString(NodeIndexUrl, 30);
                MatchCollection matches = Regex.Matches(json, "\"version\"\\s*:\\s*\"v(\\d+\\.\\d+\\.\\d+)\"");
                foreach (Match m in matches)
                {
                    int start = m.Index;
                    int next = json.IndexOf("\"version\"", start + m.Length);
                    int len = (next < 0 ? json.Length : next) - start;
                    if (len > 1200) len = 1200;
                    string chunk = json.Substring(start, len);
                    if (Regex.IsMatch(chunk, "\"lts\"\\s*:\\s*\"")) return m.Groups[1].Value;
                }
                p.Log("Node.js LTS 버전을 찾지 못해 기본 버전으로 진행합니다.");
            }
            catch (Exception ex) { p.Log("Node.js 버전 목록을 가져오지 못했습니다: " + ex.Message); }
            p.Log("기본 Node.js v" + FallbackNode + " (LTS)로 진행합니다.");
            return FallbackNode;
        }

        private static void VerifyNodeChecksum(string version, string fileName, string zipPath, InstallProgress p)
        {
            try
            {
                string text = Http.GetString("https://nodejs.org/dist/v" + version + "/SHASUMS256.txt", 30);
                string expected = null;
                string[] lines = text.Split(new char[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                for (int i = 0; i < lines.Length; i++)
                {
                    string[] parts = lines[i].Trim().Split(new char[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
                    if (parts.Length >= 2 && string.Equals(parts[parts.Length - 1].TrimStart('*'), fileName, StringComparison.OrdinalIgnoreCase))
                    { expected = parts[0].ToLowerInvariant(); break; }
                }
                if (string.IsNullOrEmpty(expected)) { p.Log("Node.js 체크섬 목록에서 파일을 찾지 못해 검증을 건너뜁니다."); return; }
                string actual = Http.Sha256File(zipPath);
                if (!string.Equals(expected, actual, StringComparison.OrdinalIgnoreCase))
                    throw new SetupException("Node.js 다운로드 파일의 체크섬이 일치하지 않습니다.");
                p.Log("Node.js SHA-256 검증 통과");
            }
            catch (SetupException) { throw; }
            catch (Exception ex) { p.Log("Node.js 체크섬 검증을 건너뜁니다: " + ex.Message); }
        }

        private static void RegisterUninstall(string installDir, string version)
        {
            string localDir = Paths.InstallerLocalDir();
            Directory.CreateDirectory(localDir);
            string uninstaller = Paths.UninstallerExe();
            string self = Assembly.GetExecutingAssembly().Location;
            if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(uninstaller), StringComparison.OrdinalIgnoreCase))
                File.Copy(self, uninstaller, true);
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey("Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BitgaramWebDeck"))
            {
                key.SetValue("DisplayName", "Bitgaram WebDeck");
                key.SetValue("DisplayVersion", version);
                key.SetValue("Publisher", "Bitgaram WebDeck");
                key.SetValue("InstallLocation", installDir);
                key.SetValue("DisplayIcon", Path.Combine(installDir, "icons", "app.ico"));
                key.SetValue("UninstallString", "\"" + uninstaller + "\" --uninstall");
                key.SetValue("QuietUninstallString", "\"" + uninstaller + "\" --uninstall --silent");
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                long sizeKb = Fs.DirectorySize(installDir) / 1024;
                key.SetValue("EstimatedSize", (int)Math.Min(sizeKb, int.MaxValue), RegistryValueKind.DWord);
            }
        }
    }

    internal static class UninstallerEngine
    {
        public static UninstallResult Run(Options opt, InstallProgress p)
        {
            p.Progress(0, "삭제 준비 중");
            p.Step("remove", "active", "OpenDeck 실행 여부를 확인하는 중");
            if (Fs.OpenDeckBusy()) throw new SetupException("OpenDeck이 실행 중입니다. 완전히 종료한 뒤 다시 시도해 주세요.");

            string dir = opt.InstallDir;
            if (string.IsNullOrEmpty(dir)) dir = ReadInstallLocation();
            if (string.IsNullOrEmpty(dir)) dir = Paths.DefaultInstallDir();
            // Never wipe a developer checkout that happens to live at the install path.
            if (File.Exists(Path.Combine(dir, "plugin.js")) && Directory.Exists(Path.Combine(dir, "lib")))
                throw new SetupException("개발용 소스 폴더는 제거할 수 없습니다: " + dir);

            p.Progress(15, "플러그인 삭제 중");
            p.Step("remove", "active", "플러그인 폴더를 삭제하는 중");
            if (Directory.Exists(dir)) { Fs.DeleteDirectory(dir); p.Log("플러그인 폴더를 삭제했습니다: " + dir); }
            else p.Log("플러그인 폴더가 없습니다: " + dir);
            p.Step("remove", "done", "플러그인 삭제 완료");
            p.Progress(55, "제거 정보 정리 중");

            p.Step("cleanup", "active", "제거 정보를 정리하는 중");
            try
            {
                Registry.CurrentUser.DeleteSubKeyTree("Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BitgaramWebDeck", false);
                p.Log("Windows 설정 > 앱의 제거 항목을 삭제했습니다.");
            }
            catch { }

            string self = Assembly.GetExecutingAssembly().Location;
            string localDir = Paths.InstallerLocalDir();
            string expectedUninstaller = Paths.UninstallerExe();
            bool isInstalledUninstaller = string.Equals(Path.GetFullPath(self), Path.GetFullPath(expectedUninstaller), StringComparison.OrdinalIgnoreCase);

            if (opt.RemoveSettings)
            {
                try
                {
                    if (Directory.Exists(Paths.SettingsDir())) { Fs.DeleteDirectory(Paths.SettingsDir()); p.Log("저장된 설정을 삭제했습니다: " + Paths.SettingsDir()); }
                }
                catch (Exception ex) { p.Log("설정 삭제 실패: " + ex.Message); }
                if (isInstalledUninstaller) Fs.ScheduleDirectoryDelete(localDir);
                p.Step("cleanup", "done", "저장된 설정까지 삭제 완료");
            }
            else
            {
                if (isInstalledUninstaller) Fs.ScheduleSelfDelete(self);
                p.Step("cleanup", "done", "저장된 설정은 유지합니다");
            }
            p.Progress(100, "삭제 완료!");

            UninstallResult result = new UninstallResult();
            result.RemovedDir = dir;
            result.RemovedSettings = opt.RemoveSettings;
            return result;
        }

        private static string ReadInstallLocation()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey("Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BitgaramWebDeck"))
                {
                    if (key != null)
                    {
                        object v = key.GetValue("InstallLocation");
                        if (v != null && v.ToString().Length > 0) return v.ToString();
                    }
                }
            }
            catch { }
            return null;
        }
    }
}
