using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("Dusk Community Setup")]
[assembly: AssemblyProduct("Dusk Community")]
[assembly: AssemblyCompany("Draftworks")]

internal static class Setup
{
    private const string Title = "Dusk Community Setup";

    [STAThread]
    private static int Main(string[] args)
    {
        bool quiet = Array.Exists(args, arg => String.Equals(arg, "/quiet", StringComparison.OrdinalIgnoreCase));
        string mode = "";
        foreach (string arg in args)
        {
            switch (arg.ToLowerInvariant())
            {
                case "/quiet": mode = " /quiet"; break;
                case "/passive": if (!quiet) mode = " /passive"; break;
                case "/norestart": break;
                default:
                    if (!quiet) MessageBox.Show("Dusk-Setup.exe [/quiet | /passive] [/norestart]", Title);
                    return arg == "/?" ? 0 : 87;
            }
        }

        string folder = Path.Combine(Path.GetTempPath(), "DuskSetup-" + Guid.NewGuid().ToString("N"));
        string msi = Path.Combine(folder, "Dusk-Setup.msi");
        try
        {
            Directory.CreateDirectory(folder);
            using (Stream input = Assembly.GetExecutingAssembly().GetManifestResourceStream("Dusk-Setup.msi"))
            using (Stream output = new FileStream(msi, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                input.CopyTo(output);

            var start = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "msiexec.exe"),
                "/i \"" + msi + "\" /norestart" + mode) { UseShellExecute = false };
            using (var installer = Process.Start(start))
            {
                installer.WaitForExit();
                return installer.ExitCode;
            }
        }
        catch (Exception e)
        {
            if (!quiet) MessageBox.Show(e.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1603;
        }
        finally
        {
            try { File.Delete(msi); Directory.Delete(folder); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }
    }
}
