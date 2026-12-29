using System;
using System.IO;
using System.Drawing;
using System.Reflection;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Dusk Community")]
[assembly: AssemblyProduct("Dusk Community")]
[assembly: AssemblyCompany("Draftworks")]
[assembly: AssemblyVersion("0.2.0.0")]
[assembly: AssemblyFileVersion("0.2.0.0")]

internal sealed class DuskWindow : Form {
    const string Home = "http://127.0.0.1:4317/";
    static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    static readonly bool Portable = File.Exists(Path.Combine(Root,"portable.txt"));
    readonly WebView2 view = new WebView2();
    readonly Label loading = new Label();
    Process server;
    string folder;
    bool switching;
    readonly bool test;

    DuskWindow(string[] args) {
        test = args.Length==1 && args[0]=="--smoke-test";
        if (args.Length==1 && Directory.Exists(args[0])) folder=Path.GetFullPath(args[0]);
        Text = "Dusk Community";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(560,480);
        ClientSize = new Size(Math.Min(Screen.PrimaryScreen.WorkingArea.Width-40,1200),
            Math.Min(Screen.PrimaryScreen.WorkingArea.Height-80,800));
        BackColor = Color.FromArgb(14,17,22);
        ForeColor = Color.White;
        loading.Text = "Starting Dusk Community…";
        loading.Font = new Font("Segoe UI",15);
        loading.TextAlign = ContentAlignment.MiddleCenter;
        loading.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        Controls.Add(loading);
        loading.BringToFront();
        if (test) { ShowInTaskbar=false; Opacity=0; }
        Shown += async (s,e) => {
            try {
                var path = Portable ? Path.Combine(Root,"Data","WebView") :
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Draftworks","Dusk Community","WebView");
                var env = await CoreWebView2Environment.CreateAsync(null,path);
                await view.EnsureCoreWebView2Async(env);
                var web = view.CoreWebView2;
                web.Settings.AreHostObjectsAllowed=false;
                web.Settings.IsStatusBarEnabled=false;
                web.NavigationStarting += (sender,ev)=>{ if(ev.Uri!=Home) ev.Cancel=true; };
                web.NewWindowRequested += (sender,ev)=>ev.Handled=true;
                web.PermissionRequested += (sender,ev)=>ev.State=CoreWebView2PermissionState.Deny;
                web.WebMessageReceived += (sender,ev)=>{
                    if (ev.Source!=Home || switching) return;
                    string msg;
                    try { msg=ev.TryGetWebMessageAsString(); } catch { return; }
                    if (msg=="folder" || msg=="restart") BeginInvoke(new Action(()=>Switch(msg)));
                };
                web.NavigationCompleted += async (sender,ev)=>{
                    try {
                        if (!ev.IsSuccess || web.Source!=Home) throw new Exception("Could not open the local Dusk server.");
                        await web.ExecuteScriptAsync(File.ReadAllText(Path.Combine(Root,"app","desktop.js")));
                        loading.Visible=false;
                        switching=false;
                        if (test) {
                            string check=await web.ExecuteScriptAsync("Boolean(document.getElementById('openProject') && document.getElementById('checkUpdates') && document.getElementById('composer'))");
                            Environment.ExitCode=check=="true"?0:3;
                            Close();
                        }
                    } catch(Exception ex) { Fail(ex.Message); }
                };
                await StartServer();
            } catch (WebView2RuntimeNotFoundException) {
                Fail("Install the Microsoft Edge WebView2 Evergreen Runtime and reopen Dusk Community.\nhttps://developer.microsoft.com/microsoft-edge/webview2/");
            } catch (Exception ex) { Fail(ex.Message); }
        };
    }

    async void Switch(string msg) {
        if (switching || IsDisposed) return;
        var next=folder;
        if (msg=="folder") {
            using (var picker=new FolderBrowserDialog()) {
                picker.Description="Choose a project for Dusk. You select which files to share in Code.";
                picker.ShowNewFolderButton=false;
                if (picker.ShowDialog(this)!=DialogResult.OK) return;
                next=picker.SelectedPath;
            }
        }
        var used=await view.CoreWebView2.ExecuteScriptAsync("Boolean(document.querySelector('#messages article, #history button') || document.querySelector('#prompt').value)");
        if (used!="false" && MessageBox.Show(this,"Restarting clears this chat session and any pending edits. Continue?",
            Text,MessageBoxButtons.OKCancel,MessageBoxIcon.Warning)!=DialogResult.OK) return;
        folder=next;
        try { StopServer(); await StartServer(); } catch(Exception ex) { Fail(ex.Message); }
    }

    async Task StartServer() {
        switching=true;
        loading.Visible=true;
        loading.BringToFront();
        var start=new ProcessStartInfo(Path.Combine(Root,"runtime","node.exe"));
        start.UseShellExecute=false;
        start.CreateNoWindow=true;
        start.WorkingDirectory=Root;
        start.RedirectStandardOutput=start.RedirectStandardError=start.RedirectStandardInput=true;
        start.Arguments="app/desktop.mjs";
        if (folder!=null) start.Arguments+=" \""+(folder.EndsWith("\\")?folder+"\\":folder)+"\"";
        start.EnvironmentVariables.Remove("NODE_OPTIONS");
        start.EnvironmentVariables.Remove("NODE_PATH");
        if (test) start.EnvironmentVariables["DUSK_NO_UPDATE"]="1";
        var ready=new TaskCompletionSource<bool>();
        var p=new Process{StartInfo=start,EnableRaisingEvents=true};
        p.OutputDataReceived+=(s,e)=>{if (e.Data=="DUSK_READY") ready.TrySetResult(true);};
        p.ErrorDataReceived+=(s,e)=>{ if (e.Data!=null) Debug.WriteLine(e.Data); };
        p.Exited+=(s,e)=>{ready.TrySetResult(false);};
        p.Start();
        server=p;
        p.BeginErrorReadLine();
        p.BeginOutputReadLine();
        if (await Task.WhenAny(ready.Task,Task.Delay(18000))!=ready.Task || !ready.Task.Result)
            throw new Exception("Dusk could not start. Close other Dusk Community instances using port 4317 and try again.");
        if (IsDisposed) return;
        Text="Dusk Community"+(folder==null?"":"  ·  "+new DirectoryInfo(folder).Name);
        view.CoreWebView2.Navigate(Home);
    }

    void StopServer() {
        var p=server;
        server=null;
        if(p==null) return;
        try {
            p.StandardInput.Close();
            if(!p.WaitForExit(1800)) { p.Kill(); p.WaitForExit(1500); }
        } catch(InvalidOperationException) {} catch(IOException) {}
        p.Dispose();
    }

    void Fail(string text) {
        if (IsDisposed) return;
        Environment.ExitCode=1;
        if(!test) MessageBox.Show(this,text,"Dusk Community",MessageBoxButtons.OK,MessageBoxIcon.Error);
        else Console.Error.WriteLine(text);
        Close();
    }
    protected override void OnFormClosed(FormClosedEventArgs e) {
        StopServer();
        base.OnFormClosed(e);
    }
    [STAThread]
    static void Main(string[] args) {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new DuskWindow(args));
    }
}
