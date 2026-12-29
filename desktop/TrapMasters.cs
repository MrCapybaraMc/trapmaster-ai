// TrapMasters for Windows: the site in a window of its own, plus what a browser
// cannot do. Schematics land in the folder of Litematica, the window can stay on
// top of the game (also see-through) and a key combination hides and shows it.
// Build: desktop/build.ps1 (uses the compiler that is part of Windows, so C# 5).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

[assembly: AssemblyTitle("TrapMasters")]
[assembly: AssemblyProduct("TrapMasters")]
[assembly: AssemblyVersion("1.0.1.0")]
[assembly: AssemblyFileVersion("1.0.1.0")]

static class App
{
    public const string Version = "1.0.1";
    public const string Site = "https://trapmasters.pl/";
    const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\TrapMasters";

    public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TrapMasters");
    static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "TrapMasters");
    static readonly string Installed = Path.Combine(Home, "TrapMasters.exe");
    public static readonly uint ShowMessage = RegisterWindowMessage("TrapMasters.Show");

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string name);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);

    public static bool Polish { get { return CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "pl"; } }
    public static string T(string pl, string en) { return Polish ? pl : en; }

    [STAThread]
    static void Main(string[] args)
    {
        AppDomain.CurrentDomain.AssemblyResolve += FromResources;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string first = args.Length > 0 ? args[0] : "";
        if (first == "/uninstall") { Uninstall(); return; }

        bool here = string.Equals(Path.GetFullPath(Application.ExecutablePath), Path.GetFullPath(Installed), StringComparison.OrdinalIgnoreCase);
        if (!here && first != "/portable")
        {
            DialogResult answer = MessageBox.Show(
                T("Zainstalować TrapMasters na tym komputerze?\n\nTak: skrót na pulpicie i w menu Start.\nNie: tylko uruchom, bez instalowania.",
                  "Install TrapMasters on this computer?\n\nYes: a shortcut on the desktop and in the Start menu.\nNo: just run it, install nothing."),
                "TrapMasters", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (answer == DialogResult.Cancel) return;
            if (answer == DialogResult.Yes)
            {
                try { Install(); Process.Start(Installed); }
                catch (Exception e) { MessageBox.Show(T("Nie udało się zainstalować. Zamknij TrapMasters, jeśli jest otwarty, i spróbuj ponownie.\n\n", "Could not install. Close TrapMasters if it is open and try again.\n\n") + e.Message, "TrapMasters"); }
                return;
            }
        }

        bool alone;
        using (new Mutex(true, "TrapMasters.App", out alone))
        {
            // A second start only brings the first window back.
            if (!alone) { PostMessage((IntPtr)0xffff, ShowMessage, IntPtr.Zero, IntPtr.Zero); return; }
            Run();
        }
    }

    // Kept apart, so that the libraries are looked for only after FromResources is ready.
    static void Run() { Application.Run(new MainWindow()); }

    static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

    static byte[] Bytes(string name)
    {
        using (Stream source = Resource(name))
        using (MemoryStream copy = new MemoryStream()) { source.CopyTo(copy); return copy.ToArray(); }
    }

    static Assembly FromResources(object sender, ResolveEventArgs e)
    {
        string name = new AssemblyName(e.Name).Name + ".dll";
        return Resource(name) == null ? null : Assembly.Load(Bytes(name));
    }

    // The one native library has to be a real file.
    public static string LoaderFolder()
    {
        string bits = Environment.Is64BitProcess ? "x64" : "x86";
        string folder = Path.Combine(Data, "loader", Version, bits);
        string file = Path.Combine(folder, "WebView2Loader.dll");
        byte[] bytes = Bytes("loader." + bits);
        if (!File.Exists(file) || new FileInfo(file).Length != bytes.Length) { Directory.CreateDirectory(folder); File.WriteAllBytes(file, bytes); }
        return folder;
    }

    static string[] Shortcuts()
    {
        return new[] {
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "TrapMasters.lnk"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "TrapMasters.lnk"),
        };
    }

    static void Install()
    {
        Directory.CreateDirectory(Home);
        File.Copy(Application.ExecutablePath, Installed, true);
        Type type = Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell = Activator.CreateInstance(type);
        foreach (string path in Shortcuts())
        {
            dynamic link = shell.CreateShortcut(path);
            link.TargetPath = Installed;
            link.WorkingDirectory = Home;
            link.Save();
        }
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(UninstallKey))
        {
            key.SetValue("DisplayName", "TrapMasters");
            key.SetValue("DisplayVersion", Version);
            key.SetValue("Publisher", "TrapMasters");
            key.SetValue("DisplayIcon", Installed);
            key.SetValue("InstallLocation", Home);
            key.SetValue("UninstallString", "\"" + Installed + "\" /uninstall");
            key.SetValue("NoModify", 1);
            key.SetValue("NoRepair", 1);
        }
    }

    static void Uninstall()
    {
        if (MessageBox.Show(T("Odinstalować TrapMasters?\n\nKonto i pobrane schematy zostaną.", "Uninstall TrapMasters?\n\nYour account and downloaded schematics stay."), "TrapMasters", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
        foreach (string path in Shortcuts()) try { File.Delete(path); } catch (IOException) { }
        Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);
        // A running program cannot delete itself, so a command waits until it is gone.
        ProcessStartInfo later = new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del /q \"" + Installed + "\" & rmdir \"" + Home + "\"");
        later.CreateNoWindow = true;
        later.UseShellExecute = false;
        later.WorkingDirectory = Path.GetTempPath();
        Process.Start(later);
    }
}

// Small settings in a plain text file: name=value.
class Settings
{
    readonly string file = Path.Combine(App.Data, "settings.txt");
    readonly Dictionary<string, string> values = new Dictionary<string, string>();

    public Settings()
    {
        try
        {
            foreach (string line in File.ReadAllLines(file)) { int at = line.IndexOf('='); if (at > 0) values[line.Substring(0, at)] = line.Substring(at + 1); }
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    public string this[string name]
    {
        get { string value; return values.TryGetValue(name, out value) ? value : ""; }
        set
        {
            values[name] = value;
            StringBuilder text = new StringBuilder();
            foreach (KeyValuePair<string, string> pair in values) text.AppendLine(pair.Key + "=" + pair.Value);
            try { Directory.CreateDirectory(App.Data); File.WriteAllText(file, text.ToString()); } catch (IOException) { }
        }
    }
}

class DarkColors : ProfessionalColorTable
{
    static readonly Color Back = Color.FromArgb(22, 8, 9), Hot = Color.FromArgb(92, 18, 18), Rim = Color.FromArgb(163, 22, 22);
    public override Color ToolStripGradientBegin { get { return Back; } }
    public override Color ToolStripGradientMiddle { get { return Back; } }
    public override Color ToolStripGradientEnd { get { return Back; } }
    public override Color ToolStripBorder { get { return Rim; } }
    public override Color ToolStripDropDownBackground { get { return Back; } }
    public override Color MenuBorder { get { return Rim; } }
    public override Color MenuItemBorder { get { return Rim; } }
    public override Color MenuItemSelected { get { return Hot; } }
    public override Color MenuItemSelectedGradientBegin { get { return Hot; } }
    public override Color MenuItemSelectedGradientEnd { get { return Hot; } }
    public override Color MenuItemPressedGradientBegin { get { return Hot; } }
    public override Color MenuItemPressedGradientEnd { get { return Hot; } }
    public override Color ButtonSelectedGradientBegin { get { return Hot; } }
    public override Color ButtonSelectedGradientMiddle { get { return Hot; } }
    public override Color ButtonSelectedGradientEnd { get { return Hot; } }
    public override Color ButtonPressedGradientBegin { get { return Rim; } }
    public override Color ButtonPressedGradientMiddle { get { return Rim; } }
    public override Color ButtonPressedGradientEnd { get { return Rim; } }
    public override Color ButtonCheckedGradientBegin { get { return Rim; } }
    public override Color ButtonCheckedGradientMiddle { get { return Rim; } }
    public override Color ButtonCheckedGradientEnd { get { return Rim; } }
    public override Color ButtonSelectedBorder { get { return Rim; } }
    public override Color ImageMarginGradientBegin { get { return Back; } }
    public override Color ImageMarginGradientMiddle { get { return Back; } }
    public override Color ImageMarginGradientEnd { get { return Back; } }
    public override Color OverflowButtonGradientBegin { get { return Rim; } }
    public override Color OverflowButtonGradientMiddle { get { return Rim; } }
    public override Color OverflowButtonGradientEnd { get { return Rim; } }
    public override Color SeparatorDark { get { return Hot; } }
    public override Color SeparatorLight { get { return Back; } }
}

class MainWindow : Form
{
    const int HotKey = 1, WmHotKey = 0x0312;
    static readonly string[] Schematics = { ".litematic", ".schem", ".schematic", ".nbt" };
    static readonly int[] Levels = { 100, 85, 70, 55 };

    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr window, int id, uint modifiers, uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr window, int id);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);

    readonly Settings settings = new Settings();
    readonly WebView2 web = new WebView2();
    readonly ToolStrip bar = new ToolStrip();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly ToolStripButton pin, mini, update;
    readonly ToolStripDropDownButton glass;
    readonly System.Windows.Forms.Timer keep = new System.Windows.Forms.Timer();
    readonly System.Windows.Forms.Timer again = new System.Windows.Forms.Timer();
    DateTime crashed = DateTime.MinValue;
    string wanted = App.Site;
    Rectangle normal;
    FormWindowState before;
    string lastFile = "";
    bool offline;
    float scale = 1;

    static string T(string pl, string en) { return App.T(pl, en); }

    public MainWindow()
    {
        Text = "TrapMasters";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(10, 5, 6);
        AutoScaleMode = AutoScaleMode.Dpi;
        MinimumSize = new Size(340, 380);
        StartPosition = FormStartPosition.CenterScreen;
        Rectangle screen = Screen.PrimaryScreen.WorkingArea;
        using (Graphics g = CreateGraphics()) scale = g.DpiX / 96f;
        Size = new Size(Math.Min((int)(1280 * scale), screen.Width * 9 / 10), Math.Min((int)(840 * scale), screen.Height * 9 / 10));

        bar.Dock = DockStyle.Top;
        bar.GripStyle = ToolStripGripStyle.Hidden;
        bar.Renderer = new ToolStripProfessionalRenderer(new DarkColors());
        bar.ForeColor = Color.FromArgb(245, 237, 237);
        bar.Font = new Font("Segoe UI", 10f);
        bar.Padding = new Padding(6, 4, 6, 4);
        Button("←", T("Wstecz", "Back"), delegate { if (web.CoreWebView2 != null && web.CoreWebView2.CanGoBack) web.CoreWebView2.GoBack(); });
        Button("⟳", T("Odśwież", "Reload"), delegate { if (web.CoreWebView2 == null) return; if (offline) Open(App.Site); else web.CoreWebView2.Reload(); });
        Button("⌂", T("Strona główna", "Home"), delegate { Open(App.Site); });
        bar.Items.Add(new ToolStripSeparator());
        pin = Button(T("Na wierzchu", "On top"), T("Zostaje nad Minecraftem (gra w oknie lub w trybie bez ramek)", "Stays above Minecraft (windowed or borderless game)"), delegate { Pin(!TopMost); });
        mini = Button("Mini", T("Małe okno w rogu ekranu", "A small window in the corner"), delegate { Mini(!mini.Checked); });
        glass = Drop(T("Przezroczystość", "See-through"));
        foreach (int level in Levels) { int chosen = level; Item(glass, level + "%", delegate { See(chosen); }); }
        ToolStripDropDownButton files = Drop(T("Schematy", "Schematics"));
        Item(files, T("Otwórz folder", "Open the folder"), delegate { OpenFolder(); });
        Item(files, T("Zmień folder…", "Change the folder…"), delegate { ChooseFolder(); });
        update = Button(T("Nowa wersja", "New version"), T("Otwórz stronę z nową wersją", "Open the page with the new version"), delegate { External(App.Site + "#aplikacja"); });
        update.Visible = false;

        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = BackColor;
        Controls.Add(web);
        Controls.Add(bar);

        tray.Icon = Icon;
        tray.Text = "TrapMasters (Ctrl + Alt + T)";
        tray.Visible = true;
        tray.MouseClick += delegate(object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) Reveal(); };
        tray.BalloonTipClicked += delegate { if (lastFile != "") Process.Start("explorer.exe", "/select,\"" + lastFile + "\""); };
        ContextMenuStrip menu = new ContextMenuStrip();
        menu.Items.Add(T("Pokaż", "Show"), null, delegate { Reveal(); });
        menu.Items.Add(T("Zamknij", "Quit"), null, delegate { Close(); });
        tray.ContextMenuStrip = menu;

        keep.Interval = 1000;
        keep.Tick += delegate { KeepOnTop(); };
        // Without internet the app tries by itself, so nobody has to press anything.
        again.Interval = 10000;
        again.Tick += delegate { if (offline && System.Net.NetworkInformation.NetworkInterface.GetIsNetworkAvailable()) Open(wanted); };
        Shown += delegate { Start(); };
        FormClosed += delegate { tray.Visible = false; tray.Dispose(); UnregisterHotKey(Handle, HotKey); };
    }

    ToolStripButton Button(string text, string hint, EventHandler click)
    {
        ToolStripButton item = new ToolStripButton(text, null, click);
        item.ToolTipText = hint;
        item.AccessibleName = hint;
        item.Margin = new Padding(2, 0, 2, 0);
        item.Padding = new Padding(4, 2, 4, 2);
        bar.Items.Add(item);
        return item;
    }

    ToolStripDropDownButton Drop(string text)
    {
        ToolStripDropDownButton item = new ToolStripDropDownButton(text + " ▾");
        item.ShowDropDownArrow = false;
        item.Margin = new Padding(2, 0, 2, 0);
        item.Padding = new Padding(4, 2, 4, 2);
        bar.Items.Add(item);
        return item;
    }

    void Item(ToolStripDropDownButton menu, string text, EventHandler click)
    {
        ToolStripItem item = menu.DropDownItems.Add(text, null, click);
        item.ForeColor = bar.ForeColor;
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        int dark = 1;
        try { DwmSetWindowAttribute(Handle, 20, ref dark, 4); } catch (DllNotFoundException) { }
        RegisterHotKey(Handle, HotKey, 0x4003, (uint)Keys.T); // Ctrl + Alt, without repeating
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WmHotKey && m.WParam.ToInt32() == HotKey) { if (Visible && WindowState != FormWindowState.Minimized) Hide(); else Reveal(); }
        else if (m.Msg == (int)App.ShowMessage) Reveal();
        base.WndProc(ref m);
    }

    void Reveal()
    {
        Show();
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
        web.Focus();
    }

    void Pin(bool on) { TopMost = on; pin.Checked = on; keep.Enabled = on; KeepOnTop(); }

    // Windows sometimes forgets the place on top, so it is asked for again and again.
    // 0x13: do not move, do not resize, do not take the keyboard from the game.
    void KeepOnTop() { if (TopMost && Visible) SetWindowPos(Handle, (IntPtr)(-1), 0, 0, 0, 0, 0x13); }

    void See(int percent)
    {
        Opacity = percent / 100.0;
        // See-through makes sense only above something.
        if (percent < 100) Pin(true);
    }

    void Mini(bool on)
    {
        mini.Checked = on;
        if (on)
        {
            if (WindowState != FormWindowState.Normal) WindowState = FormWindowState.Normal;
            normal = Bounds;
            Rectangle area = Screen.FromControl(this).WorkingArea;
            Size small = new Size(Math.Min((int)(400 * scale), area.Width), Math.Min((int)(620 * scale), area.Height * 4 / 5));
            Bounds = new Rectangle(area.Right - small.Width - 12, area.Bottom - small.Height - 12, small.Width, small.Height);
        }
        else if (!normal.IsEmpty) Bounds = normal;
        Pin(on);
    }

    // The web view ------------------------------------------------------------
    async void Start()
    {
        try
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(App.LoaderFolder());
            CoreWebView2EnvironmentOptions options = new CoreWebView2EnvironmentOptions();
            CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(App.Data, "web"), options);
            await web.EnsureCoreWebView2Async(environment);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            MessageBox.Show(T("Brakuje składnika Microsoft Edge WebView2. Otworzę stronę Microsoftu, z której można go pobrać.", "Microsoft Edge WebView2 is missing. The Microsoft page where you can get it will open now."), "TrapMasters");
            External("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
            return;
        }
        catch (Exception e) { MessageBox.Show(T("Nie udało się uruchomić aplikacji.\n\n", "The app could not start.\n\n") + e.Message, "TrapMasters"); Close(); return; }

        CoreWebView2 core = web.CoreWebView2;
        CoreWebView2Settings set = core.Settings;
        set.UserAgent += " TrapMastersApp/" + App.Version;
        set.AreDevToolsEnabled = false;
        set.IsStatusBarEnabled = false;
        set.AreHostObjectsAllowed = false;
        set.IsWebMessageEnabled = false;
        core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e)
        {
            // Only the site itself opens here; every other address goes to the browser.
            if (Ours(e.Uri)) { wanted = e.Uri; return; }
            if (e.Uri.StartsWith("data:text/html", StringComparison.Ordinal) || e.Uri == "about:blank") return;
            e.Cancel = true;
            if (e.IsUserInitiated) External(e.Uri);
        };
        core.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e)
        {
            e.Handled = true;
            if (Ours(e.Uri)) Open(e.Uri); else if (e.IsUserInitiated) External(e.Uri);
        };
        core.NavigationCompleted += delegate(object s, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (e.IsSuccess) { if (!offline) again.Stop(); return; }
            CoreWebView2WebErrorStatus why = e.WebErrorStatus;
            if (why == CoreWebView2WebErrorStatus.HostNameNotResolved || why == CoreWebView2WebErrorStatus.Disconnected || why == CoreWebView2WebErrorStatus.CannotConnect || why == CoreWebView2WebErrorStatus.Timeout || why == CoreWebView2WebErrorStatus.ConnectionAborted || why == CoreWebView2WebErrorStatus.ConnectionReset || why == CoreWebView2WebErrorStatus.ServerUnreachable) Offline();
        };
        // A crashed page is opened again; a second crash within a minute is left alone.
        core.ProcessFailed += delegate(object s, CoreWebView2ProcessFailedEventArgs e)
        {
            if (e.ProcessFailedKind != CoreWebView2ProcessFailedKind.RenderProcessExited && e.ProcessFailedKind != CoreWebView2ProcessFailedKind.RenderProcessUnresponsive) return;
            if ((DateTime.UtcNow - crashed).TotalSeconds < 60) return;
            crashed = DateTime.UtcNow;
            BeginInvoke((MethodInvoker)delegate { Open(wanted); });
        };
        core.DownloadStarting += Download;
        // Several files of one trap in a row are normal on this site.
        core.PermissionRequested += delegate(object s, CoreWebView2PermissionRequestedEventArgs e)
        {
            if (e.PermissionKind == CoreWebView2PermissionKind.MultipleAutomaticDownloads && Ours(e.Uri)) e.State = CoreWebView2PermissionState.Allow;
        };
        core.DocumentTitleChanged += delegate { string title = core.DocumentTitle; Text = title == "" || offline || title == "about:blank" || title.StartsWith("TrapMasters", StringComparison.Ordinal) ? "TrapMasters" : title + " · TrapMasters"; };
        core.ContainsFullScreenElementChanged += delegate { FullScreen(core.ContainsFullScreenElement); };
        Open(App.Site);
        CheckVersion();
    }

    static bool Ours(string address)
    {
        Uri uri;
        return Uri.TryCreate(address, UriKind.Absolute, out uri) && uri.Scheme == "https" && (uri.Host == "trapmasters.pl" || uri.Host == "www.trapmasters.pl");
    }

    void Open(string address) { offline = false; if (web.CoreWebView2 != null) web.CoreWebView2.Navigate(address); }

    // Only web addresses ever reach Windows, never files or programs.
    static void External(string address)
    {
        Uri uri;
        if (Uri.TryCreate(address, UriKind.Absolute, out uri) && (uri.Scheme == "https" || uri.Scheme == "http")) Process.Start(uri.AbsoluteUri);
    }

    void Offline()
    {
        offline = true;
        again.Start();
        web.CoreWebView2.NavigateToString("<!doctype html><meta charset=utf-8><style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#0a0506;color:#f5eded;font:18px 'Segoe UI',sans-serif}h1{color:#f87171}a{display:inline-block;margin-top:1em;padding:.8em 1.6em;border-radius:10px;background:#a31616;color:#fff;text-decoration:none}</style><div><h1>"
            + T("Brak internetu", "No internet") + "</h1><p>" + T("Sprawdź połączenie i spróbuj jeszcze raz.", "Check the connection and try again.") + "</p><a href='" + App.Site + "'>" + T("Spróbuj ponownie", "Try again") + "</a></div>");
    }

    void FullScreen(bool on)
    {
        bar.Visible = !on;
        if (on) { before = WindowState; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; }
        else { FormBorderStyle = FormBorderStyle.Sizable; WindowState = before; }
    }

    // Schematics ----------------------------------------------------------------
    // Litematica and most schematic mods read .minecraft\schematics.
    string Folder()
    {
        string chosen = settings["schematics"];
        if (chosen != "" && Directory.Exists(chosen)) return chosen;
        string game = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), ".minecraft");
        return Directory.Exists(game) ? Path.Combine(game, "schematics") : "";
    }

    void Download(object sender, CoreWebView2DownloadStartingEventArgs e)
    {
        string name = Path.GetFileName(e.ResultFilePath);
        if (Array.IndexOf(Schematics, Path.GetExtension(name).ToLowerInvariant()) < 0) return;
        string folder = Folder();
        if (folder == "") return; // no game here: the file goes to Downloads as usual
        try { Directory.CreateDirectory(folder); } catch (Exception) { return; }
        string target = Path.Combine(folder, name);
        for (int i = 2; File.Exists(target); i++) target = Path.Combine(folder, Path.GetFileNameWithoutExtension(name) + " (" + i + ")" + Path.GetExtension(name));
        e.ResultFilePath = target;
        e.Handled = true;
        CoreWebView2DownloadOperation job = e.DownloadOperation;
        job.StateChanged += delegate
        {
            if (job.State == CoreWebView2DownloadState.Completed) { lastFile = target; Tell(T("Schemat gotowy w grze", "Schematic ready in the game"), Path.GetFileName(target) + "\n" + folder); }
            else if (job.State == CoreWebView2DownloadState.Interrupted) Tell(T("Nie udało się pobrać schematu", "The schematic was not downloaded"), name);
        };
    }

    void Tell(string title, string text) { tray.ShowBalloonTip(5000, title, text, ToolTipIcon.Info); }

    void OpenFolder()
    {
        string folder = Folder();
        if (folder == "") { ChooseFolder(); return; }
        Directory.CreateDirectory(folder);
        Process.Start("explorer.exe", "\"" + folder + "\"");
    }

    void ChooseFolder()
    {
        using (FolderBrowserDialog dialog = new FolderBrowserDialog())
        {
            dialog.Description = T("Gdzie zapisywać schematy? Zwykle jest to folder „schematics” w folderze gry.", "Where should schematics go? Usually the \"schematics\" folder inside the game folder.");
            dialog.SelectedPath = Folder();
            if (dialog.ShowDialog(this) == DialogResult.OK) settings["schematics"] = dialog.SelectedPath;
        }
    }

    // A newer version is only announced; nothing is ever installed by itself.
    async void CheckVersion()
    {
        try
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            using (WebClient client = new WebClient())
            {
                Version latest;
                string text = await client.DownloadStringTaskAsync(App.Site + "app/version.txt");
                if (System.Version.TryParse(text.Trim(), out latest) && latest > new Version(App.Version)) update.Visible = true;
            }
        }
        catch (WebException) { }
    }
}
