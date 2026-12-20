/**
 * The alternative text and caption of every screenshot, one entry per file in
 * `src/screenshots.json`, as `[text, czech]` pairs in page order: the alternative text
 * first, the caption second.
 *
 * These are the source strings of the caption pipeline. `scripts/localize.mjs --extract`
 * writes them into `po/uflinux-docs.pot`, so every locale captions a screenshot from its
 * own catalog and `Screenshot.astro` holds no wording of its own. The Czech is the one
 * language this file can carry, the same way `sidebar.mjs` carries its labels.
 */
export const captions = {
  'boot-menu': [
    ['The UFLinux boot menu with Start UFlinux, Advanced options, UEFI firmware, and a countdown', 'Bootovací nabídka UFLinux s položkami Start UFlinux, Advanced options a UEFI firmware a s odpočtem'],
    ['The installed system starts automatically when the countdown ends.', 'Nainstalovaný systém se spustí automaticky po skončení odpočtu.'],
  ],
  'bootsplash-spinner': [
    ['The UFLinux startup spinner and wordmark below the TianoCore firmware logo', 'Indikátor spouštění a logotyp UFLinux pod logem firmwaru TianoCore'],
    ['The spinner appears below the logo supplied by the firmware.', 'Indikátor spouštění se zobrazí pod logem, které poskytuje firmware.'],
  ],
  'downloads-page': [
    ['The UFLinux download page listing the live ISOs and installed disk images in one release', 'Stránka stahování UFLinuxu se seznamem živých ISO a obrazů nainstalovaného systému pro jedno vydání'],
    ['The download list groups images by format and links to the release notes.', 'Seznam ke stažení seskupuje obrazy podle formátu a odkazuje na poznámky k vydání.'],
  ],
  'storage-disks': [
    ['Disks showing a selected USB drive, its partition details, and the open drive menu', 'Disky s vybraným USB diskem, podrobnostmi o jeho oddílu a otevřenou nabídkou disku'],
    ['The drive menu contains disk-wide actions. Expand a volume to see its partition details.', 'Nabídka disku obsahuje akce pro celý disk. Rozbalením svazku zobrazíte podrobnosti o jeho oddílu.'],
  ],
  'flatpak-application-page': [
    ['The VLC page in Store with the APK and Flathub choices visible in the open source menu', 'Stránka VLC v Obchodě s otevřenou nabídkou zdroje, která nabízí balíček APK a verzi z Flathubu'],
    ['Open Source to choose which copy of VLC to install.', 'V nabídce Zdroj vyberte, kterou verzi VLC chcete nainstalovat.'],
  ],
  'store-repositories-page': [
    ['Store Repositories lists APK sources and Flatpak remotes above the refresh report', 'Stránka Repozitáře v Obchodě zobrazuje zdroje APK a Flatpak nad výsledkem obnovení katalogu'],
    ['Catalogue status shows the result of the last refresh for each source.', 'Stav katalogu uvádí výsledek posledního obnovení pro každý zdroj.'],
  ],
  'start-menu': [
    ['The Start menu and taskbar on the UFLinux desktop', 'Nabídka Start a hlavní panel na ploše UFLinux'],
    ['The Start menu opens above the pinned apps on the taskbar.', 'Nabídka Start se otevře nad připnutými aplikacemi na hlavním panelu.'],
  ],
  'applications-start': [
    ['The Start menu showing installed applications', 'Nabídka Start s instalovanými aplikacemi'],
    ['Open All Applications in Start to browse the applications installed on your desktop.', 'V nabídce Start otevřete Všechny aplikace a prohlédněte si nainstalované aplikace.'],
  ],
  'taskbar-search': [
    ['Taskbar Search showing matching apps and a file', 'Hledání na hlavním panelu s nalezenými aplikacemi a souborem'],
    ['Search lists matching apps above files and shows actions for the selected result.', 'Hledání zobrazuje nalezené aplikace nad soubory a nabízí akce pro vybraný výsledek.'],
  ],
  'desktop-overview': [
    ['Overview showing Files and Settings on one desktop and an empty desktop beside it', 'Přehled se Soubory a Nastavením na jedné ploše a prázdnou plochou vedle ní'],
    ['Overview shows open windows and desktop thumbnails. Drag a window onto a thumbnail to move it.', 'Přehled zobrazuje otevřená okna a náhledy ploch. Přetažením okna na náhled ho přesunete na danou plochu.'],
  ],
  'desktop-icon-group': [
    ['Three selected icons on the UFLinux desktop', 'Tři vybrané ikony na ploše UFLinux'],
    ['Select several desktop icons to move them together.', 'Vyberte více ikon na ploše a přesuňte je společně.'],
  ],
  'window-tiling': [
    ['The Pila tiling chooser with a highlighted window position', 'Nabídka dlaždic Pila se zvýrazněnou pozicí okna'],
    ['Hover over a tile to preview where the window will snap.', 'Najeďte na dlaždici a zobrazí se náhled místa, kam se okno přichytí.'],
  ],
  'quick-network': [
    ['The UFLinux taskbar with the Network menu open', 'Hlavní panel UFLinux s otevřenou nabídkou Síť'],
    ['Use the Network icon on the taskbar to open connection controls.', 'Ovládání připojení otevřete ikonou sítě na hlavním panelu.'],
  ],
  'settings-appearance': [
    ['Appearance settings with Dark selected and the Dark Ivy wallpaper', 'Nastavení vzhledu s vybraným tmavým stylem a tapetou Dark Ivy'],
    ['Choose the style and wallpaper in Settings → Appearance.', 'Styl i tapetu vyberete v Nastavení → Vzhled.'],
  ],
  'settings-desktop': [
    ['Desktop settings with taskbar, file search, and virtual desktop controls', 'Nastavení plochy s ovládáním hlavního panelu, hledání souborů a virtuálních ploch'],
    ['Choose which taskbar controls to display and how virtual desktops are managed.', 'Vyberte ovládací prvky hlavního panelu a způsob správy virtuálních ploch.'],
  ],
  'files-home': [
    ['UFLinux Files showing the Home folder, sidebar, and view controls', 'Soubory UFLinux s domovskou složkou, postranním panelem a ovládáním zobrazení'],
    ['Use the sidebar to open folders and drives.', 'Složky a jednotky otevřete z postranního panelu.'],
  ],
  'files-applications': [
    ['The Applications page in UFLinux Files showing installed apps', 'Stránka Aplikace v Souborech UFLinux s nainstalovanými aplikacemi'],
    ['Choose Applications in the sidebar to browse installed apps.', 'Nainstalované aplikace zobrazíte volbou Aplikace v postranním panelu.'],
  ],
  'files-context': [
    ['The rounded Files context menu with actions for a selected folder', 'Zaoblená místní nabídka Souborů s akcemi pro vybranou složku'],
    ['Right-click a folder to open it in a new tab or pane, or create a desktop shortcut.', 'Kliknutím pravým tlačítkem na složku ji můžete otevřít na nové kartě či v druhém panelu nebo vytvořit zástupce na ploše.'],
  ],
  'files-preview': [
    ['UFLinux Files showing a photo in the preview pane beside its folder', 'Soubory UFLinux zobrazují fotografii v panelu náhledu vedle složky'],
    ['Select a file and press Space to open the preview.', 'Vyberte soubor a mezerníkem otevřete náhled.'],
  ],
  'files-connect': [
    ['The Connect to Server dialog with SMB address and login fields', 'Dialog Připojit k serveru s poli pro adresu SMB a přihlášení'],
    ['Choose a server type before entering the address and any credentials.', 'Před zadáním adresy a případných přihlašovacích údajů vyberte typ serveru.'],
  ],
  'software-discover': [
    ['UFLinux Software showing the Discover page and application categories', 'Centrum softwaru UFLinux se stránkou Objevovat a kategoriemi aplikací'],
    ['Discover shows featured software. The catalog depends on your sources and architecture.', 'Stránka Objevovat ukazuje vybrané aplikace. Katalog závisí na zdrojích a architektuře.'],
  ],
  'software-updates': [
    ['UFLinux Software showing an available package update', 'Centrum softwaru UFLinux s dostupnou aktualizací balíčku'],
    ['Manage → Updates lists installed and available versions and download sizes.', 'Správa → Aktualizace uvádí nainstalované a dostupné verze i velikosti ke stažení.'],
  ],
  'web-browser': [
    ['The UFLinux Web Browser in its dark appearance', 'Webový prohlížeč UFLinux v tmavém vzhledu'],
    ['UFLinux Web Browser uses horizontal tabs and a streamlined toolbar.', 'Webový prohlížeč UFLinux používá vodorovné karty a zjednodušenou lištu.'],
  ],
  'capture-overlay': [
    ['UFLinux Screen Capture overlay with screen, window, and area controls', 'Překryv snímání UFLinux s volbami pro obrazovku, okno a oblast'],
    ['Press Print Screen to choose the part of the desktop to capture.', 'Klávesou Print Screen vyberete část plochy, kterou chcete zachytit.'],
  ],
  'remote-settings': [
    ['Remote Desktop configuration in UFLinux Settings', 'Konfigurace vzdálené plochy v Nastavení UFLinux'],
    ['Remote Desktop is off on a fresh install. Open this page to configure it.', 'Po nové instalaci je vzdálená plocha vypnutá. Nastavíte ji na této stránce.'],
  ],
  'system-information': [
    ['UFLinux System Information showing the hardware overview', 'Nástroj Informace o systému UFLinux s přehledem hardwaru'],
    ['The overview shows the hardware and operating system detected in this example session.', 'Přehled ukazuje hardware a operační systém zjištěný v této ukázkové relaci.'],
  ],
  'installer-welcome': [
    ['The UFLinux graphical installer welcome screen', 'Úvodní obrazovka grafického instalátoru UFLinux'],
    ['Choose your language and keyboard, then install UFlinux or try the desktop.', 'Vyberte jazyk a klávesnici a poté UFlinux nainstalujte nebo vyzkoušejte.'],
  ],
  'installer-network': [
    ['The live installer showing an active wired connection', 'Instalátor zobrazuje aktivní kabelové připojení'],
    ['You can connect later using the network button in the toolbar.', 'Později se můžete připojit tlačítkem sítě v horní liště.'],
  ],
  'installer-storage': [
    ['The installer storage page listing example disks and partition options', 'Stránka úložiště instalátoru s ukázkovými disky a možnostmi rozdělení'],
    ['Inspect the model and capacity before selecting a disk. These drives are examples.', 'Před výběrem disku zkontrolujte model a kapacitu. Na snímku jsou ukázkové jednotky.'],
  ],
  'installer-review': [
    ['The installer review page with a summary of the planned changes', 'Stránka kontroly instalátoru se shrnutím plánovaných změn'],
    ['Review the target disk and planned changes before starting installation.', 'Před spuštěním instalace zkontrolujte cílový disk a plánované změny.'],
  ],
  'oobe-welcome': [
    ['UFlinux Setup showing the display language selector', 'Výběr jazyka v průvodci Nastavení UFlinuxu'],
    ['Choose the language you want to use on the desktop.', 'Vyberte jazyk, který chcete používat na ploše.'],
  ],
  'oobe-keyboard': [
    ['UFLinux Setup showing the keyboard layout and a test field', 'Nastavení UFLinuxu zobrazuje rozložení klávesnice a zkušební pole'],
    ['Try the keys you plan to use in your password.', 'Vyzkoušejte klávesy, které chcete použít v hesle.'],
  ],
  'oobe-network': [
    ['First-boot network setup showing an active wired connection', 'Nastavení sítě při prvním spuštění s aktivním kabelovým připojením'],
    ['You can finish setup without a network connection.', 'Průvodce můžete dokončit i bez připojení k síti.'],
  ],
  'oobe-account': [
    ['Account form with fields for your name, username, computer name and password', 'Formulář se jménem, uživatelským jménem, názvem počítače a heslem'],
    ['Your username is also your console login.', 'Uživatelským jménem se přihlašujete také na konzoli.'],
  ],
  'oobe-software': [
    ['The optional software suites available during first-boot setup', 'Volitelné sady softwaru dostupné při prvním spuštění'],
    ['Select the software suites you want to install.', 'Vyberte sady softwaru, které chcete nainstalovat.'],
  ],
  'oobe-review': [
    ['Setup summary with editable region, keyboard, account and software choices', 'Přehled nastavení oblasti, klávesnice, účtu a softwaru'],
    ['Select a row to change your choice before finishing.', 'Před dokončením můžete kliknutím na řádek změnit svou volbu.'],
  ],
  'oobe-complete': [
    ['Completed setup with the Get Started button', 'Dokončené nastavení s tlačítkem Začít'],
    ['Get Started opens the new desktop.', 'Tlačítkem Začít otevřete novou plochu.'],
  ],
  'login-screen': [
    ['The UFLinux login screen with one account selected and a Sign in button', 'Přihlašovací obrazovka UFLinux s vybraným účtem a tlačítkem Přihlásit se'],
    ['Choose your account and enter your password to sign in.', 'Vyberte účet a zadejte heslo pro přihlášení.'],
  ],
  'lock-screen': [
    ['The UFLinux lock screen showing the signed-in account and an Unlock button', 'Zamčená obrazovka UFLinux s přihlášeným účtem a tlačítkem Odemknout'],
    ['Enter your password to return to the session.', 'Zadejte heslo a vraťte se do relace.'],
  ],
  'settings-language': [
    ['Language & Region settings with the display language selected', 'Nastavení Jazyk a oblast s vybraným jazykem prostředí'],
    ['Change the display language, region and keyboard layout here.', 'Zde změníte jazyk prostředí, oblast a rozložení klávesnice.'],
  ],
  'settings-printing': [
    ['The Printing page in Settings with the enable switch', 'Stránka Tisk v Nastavení s přepínačem zapnutí'],
    ['Turn printing on to add a printer and share jobs on your network.', 'Zapnutím tisku přidáte tiskárnu a budete sdílet tisky ve své síti.'],
  ],
  'settings-displays-scale': [
    ['Display settings with the scale slider', 'Nastavení displeje s posuvníkem zvětšení'],
    ['Raise the scale to make text and icons larger on a high-resolution display.', 'Zvýšením zvětšení zvětšíte text a ikony na displeji s vysokým rozlišením.'],
  ],
  'terminal': [
    ['The Ptyxis terminal running a few commands', 'Terminál Ptyxis s několika příkazy'],
    ['Run commands in the terminal to inspect and control your computer.', 'Příkazy v terminálu slouží ke kontrole a správě počítače.'],
  ],
  'email': [
    ['The Email app asking you to add your first account', 'Aplikace E-mail vyzývá k přidání prvního účtu'],
    ['Add a mail account to start reading and writing your email.', 'Pro čtení a psaní pošty přidejte e-mailový účet.'],
  ],
  'mission-center': [
    ['Mission Center showing CPU graphs with process and memory details', 'Mission Center s grafy CPU a údaji o procesech a paměti'],
    ['Mission Center lists CPU, memory and disk activity and lets you end a process.', 'Mission Center zobrazuje vytížení CPU, paměti a disku a umožňuje ukončit proces.'],
  ],
  'notifications': [
    ['A group of notification banners above the taskbar clock', 'Skupina oznámení nad hodinami na hlavním panelu'],
    ['Apps post notifications as banners in the corner of the screen.', 'Aplikace zobrazují oznámení jako pruhy v rohu obrazovky.'],
  ],
  'notification-centre': [
    ['The clock popover with a calendar and the notification list', 'Vyskakovací okno hodin s kalendářem a seznamem oznámení'],
    ['Open the clock to see the calendar and everything you have missed.', 'Otevřením hodin zobrazíte kalendář a všechna zmeškaná oznámení.'],
  ],
  'web-store': [
    ['The UFLinux web Store front page with featured apps', 'Úvodní stránka webového obchodu UFLinux s doporučenými aplikacemi'],
    ['The web Store lists apps you can install on UFLinux.', 'Webový obchod zobrazuje aplikace, které si v UFLinux můžete nainstalovat.'],
  ],
};
