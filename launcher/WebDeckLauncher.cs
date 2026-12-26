// Bitgaram WebDeck launcher (Windows).
// Finds the bundled runtime (runtime\win-x64\node.exe), passes OpenDeck's arguments through
// unchanged, forwards stdout/stderr and ties the child to a Job Object (no orphan node.exe).
// Exit code 3 = bundled runtime missing (see %APPDATA%\BitgaramWebDeck\launcher.log).

using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace BitgaramWebDeck.Launcher
{
    internal static class Program
    {
        private const int ExitRuntimeMissing = 3;

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern IntPtr CreateJobObject(IntPtr lpJobAttributes, string lpName);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool SetInformationJobObject(IntPtr hJob, int infoClass, IntPtr lpJobObjectInfo, uint cbJobObjectInfoLength);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool AssignProcessToJobObject(IntPtr hJob, IntPtr hProcess);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool CloseHandle(IntPtr hObject);

        [StructLayout(LayoutKind.Sequential)]
        private struct JOBOBJECT_BASIC_LIMIT_INFORMATION
        {
            public long PerProcessUserTimeLimit;
            public long PerJobUserTimeLimit;
            public uint LimitFlags;
            public UIntPtr MinimumWorkingSetSize;
            public UIntPtr MaximumWorkingSetSize;
            public uint ActiveProcessLimit;
            public UIntPtr Affinity;
            public uint PriorityClass;
            public uint SchedulingClass;
        }
        [StructLayout(LayoutKind.Sequential)]
        private struct IO_COUNTERS
        {
            public ulong ReadOperationCount;
            public ulong WriteOperationCount;
            public ulong OtherOperationCount;
            public ulong ReadTransferCount;
            public ulong WriteTransferCount;
            public ulong OtherTransferCount;
        }
        [StructLayout(LayoutKind.Sequential)]
        private struct JOBOBJECT_EXTENDED_LIMIT_INFORMATION
        {
            public JOBOBJECT_BASIC_LIMIT_INFORMATION BasicLimitInformation;
            public IO_COUNTERS IoInfo;
            public UIntPtr ProcessMemoryLimit;
            public UIntPtr JobMemoryLimit;
            public UIntPtr PeakProcessMemoryUsed;
            public UIntPtr PeakJobMemoryUsed;
        }
        private const int JobObjectExtendedLimitInformation = 9;
        private const uint JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000;

        private static void WriteLauncherLog(string line)
        {
            try
            {
                string path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "BitgaramWebDeck", "launcher.log");
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                File.AppendAllText(path, DateTime.Now.ToString("s") + " " + line + Environment.NewLine, Encoding.UTF8);
            }
            catch { }
        }

        private static string QuoteArg(string arg)
        {
            if (string.IsNullOrEmpty(arg)) return "\"\"";
            bool needsQuotes = false;
            for (int i = 0; i < arg.Length; i++)
            {
                char c = arg[i];
                if (c == ' ' || c == '\t' || c == '\n' || c == '\v' || c == '"') { needsQuotes = true; break; }
            }
            if (!needsQuotes) return arg;
            StringBuilder sb = new StringBuilder();
            sb.Append('"');
            int backslashes = 0;
            for (int i = 0; i < arg.Length; i++)
            {
                char c = arg[i];
                if (c == '\\') { backslashes++; continue; }
                if (c == '"') { sb.Append('\\', backslashes * 2 + 1); sb.Append('"'); }
                else { if (backslashes > 0) sb.Append('\\', backslashes); sb.Append(c); }
                backslashes = 0;
            }
            if (backslashes > 0) sb.Append('\\', backslashes * 2);
            sb.Append('"');
            return sb.ToString();
        }

        private static string BuildChildArguments(string scriptPath, string[] argv)
        {
            StringBuilder sb = new StringBuilder();
            sb.Append(QuoteArg(scriptPath));
            for (int i = 0; i < argv.Length; i++) { sb.Append(' '); sb.Append(QuoteArg(argv[i])); }
            return sb.ToString();
        }

        private static string FindBundledRuntime(string baseDir)
        {
            string overridePath = Environment.GetEnvironmentVariable("WEBDECK_NODE");
            if (!string.IsNullOrEmpty(overridePath) && File.Exists(overridePath)) return overridePath;
            string arch = Environment.Is64BitProcess ? "win-x64" : "win-ia32";
            string candidate = Path.Combine(baseDir, "runtime", arch, "node.exe");
            if (File.Exists(candidate)) return candidate;
            candidate = Path.Combine(baseDir, "runtime", "win-x64", "node.exe");
            if (File.Exists(candidate)) return candidate;
            return null;
        }

        [STAThread]
        private static int Main(string[] args)
        {
            try
            {
                string baseDir = AppDomain.CurrentDomain.BaseDirectory;
                string script = Path.Combine(baseDir, "plugin.bundle.js");
                if (!File.Exists(script)) script = Path.Combine(baseDir, "plugin.js");
                if (!File.Exists(script)) { WriteLauncherLog("no plugin script found in " + baseDir); return ExitRuntimeMissing; }
                string node = FindBundledRuntime(baseDir);
                if (node == null)
                {
                    string msg = "bundled Node.js runtime not found under " + Path.Combine(baseDir, "runtime");
                    WriteLauncherLog(msg);
                    try { Console.Error.WriteLine("[webdeck] launcher: " + msg); } catch { }
                    return ExitRuntimeMissing;
                }
                try { Console.Out.WriteLine("[webdeck] launcher: entry=" + Path.GetFileName(script) + " runtime=" + node); } catch { }

                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = node;
                psi.Arguments = BuildChildArguments(script, args);
                psi.WorkingDirectory = baseDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;

                IntPtr job = IntPtr.Zero;
                try { job = CreateJobObject(IntPtr.Zero, null); } catch { }

                using (Process child = new Process())
                {
                    child.StartInfo = psi;
                    child.Start();
                    if (job != IntPtr.Zero)
                    {
                        try
                        {
                            JOBOBJECT_EXTENDED_LIMIT_INFORMATION info = new JOBOBJECT_EXTENDED_LIMIT_INFORMATION();
                            info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
                            int size = Marshal.SizeOf(typeof(JOBOBJECT_EXTENDED_LIMIT_INFORMATION));
                            IntPtr ptr = Marshal.AllocHGlobal(size);
                            try
                            {
                                Marshal.StructureToPtr(info, ptr, false);
                                SetInformationJobObject(job, JobObjectExtendedLimitInformation, ptr, (uint)size);
                                AssignProcessToJobObject(job, child.Handle);
                            }
                            finally { Marshal.FreeHGlobal(ptr); }
                        }
                        catch { }
                    }

                    Thread outThread = new Thread(delegate()
                    {
                        try
                        {
                            StreamReader reader = child.StandardOutput;
                            Stream stdout = Console.OpenStandardOutput();
                            char[] chars = new char[2048];
                            while (true)
                            {
                                int read = reader.Read(chars, 0, chars.Length);
                                if (read <= 0) break;
                                byte[] bytes = Encoding.UTF8.GetBytes(chars, 0, read);
                                stdout.Write(bytes, 0, bytes.Length);
                                stdout.Flush();
                            }
                        }
                        catch { }
                    });
                    Thread errThread = new Thread(delegate()
                    {
                        try
                        {
                            StreamReader reader = child.StandardError;
                            Stream stderr = Console.OpenStandardError();
                            char[] chars = new char[2048];
                            while (true)
                            {
                                int read = reader.Read(chars, 0, chars.Length);
                                if (read <= 0) break;
                                byte[] bytes = Encoding.UTF8.GetBytes(chars, 0, read);
                                stderr.Write(bytes, 0, bytes.Length);
                                stderr.Flush();
                            }
                        }
                        catch { }
                    });
                    outThread.IsBackground = true;
                    errThread.IsBackground = true;
                    outThread.Start();
                    errThread.Start();

                    child.WaitForExit();
                    outThread.Join(1000);
                    errThread.Join(1000);
                    int code = child.ExitCode;
                    if (job != IntPtr.Zero) { try { CloseHandle(job); } catch { } }
                    return code;
                }
            }
            catch (Exception ex)
            {
                WriteLauncherLog("launcher failed: " + ex);
                try { Console.Error.WriteLine("[webdeck] launcher failed: " + ex.Message); } catch { }
                return 1;
            }
        }
    }
}
