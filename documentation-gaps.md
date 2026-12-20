# What the documentation did not cover, and where it does now

Audited December 2026 against the desktop, the store, the packager and the packaging
repository. Every gap listed here is now written, in English and in Czech, and registered in
`sidebar.mjs`. The two things still open are photographs and a catalog refresh, both at the
end.

## Gaps that are now closed

| The gap | Where it is documented |
| --- | --- |
| The installed applications were never listed, so a new user had no idea what the machine ships with. | `desktop/applications.md` — every launcher, what it is for, and the sample files that come with them. |
| Disks, partitions, USB drives, SMART, encrypted volumes and where space goes: the desktop has a disks utility and no page described it. | `desktop/storage.md`. |
| Flatpak was mentioned only as a source. Nothing said how a second copy is chosen, what `--user` versus `--system` means, why updates lag, or that FlatPark's pages are sparse. | `desktop/flatpak.md`. |
| The repository layout, the signing key and its fingerprint, what the server keeps, and how `apk` reads an index. | `reference/packages.md`. |
| The commands the desktop itself answers to (`uflinux-settingsctl`, the capture tool, the Store's `--show` and `--install`), and where a user's own settings live on disk. | `reference/command-line.md`. |
| Security in the plain sense: no root password, what asks for a password, what is reachable from the network, disk encryption, the browser's defaults, the two known trade-offs. | `reference/security.md`. |
| Troubleshooting by symptom. Before this there was no page to send anybody to. | `reference/troubleshooting.md`. |
| The boot menu: what its entries are, what `Debug mode` and `Console only` do, the kernel arguments behind them, how to pick a kernel after a bad upgrade, and firmware updates through `fwupd`. | `reference/boot-and-recovery.md`. |
| How an application gets from upstream into the Store: the recipe, the pin, the metadata that turns a package into an entry, `launcher-names.json`, `aliases.json`. | `developer/adding-an-application.md`. |
| `appstream://` links: what the web Store's Install button actually does. | `reference/online-catalogs.md`, and the Czech twin. |
| The Flatpak install scope (all users or only you) and the Store's preferences file. | `desktop/software.md` — *All users or only you*, *Preferences*. |
| The Store's command-line switches, from a script. | `desktop/software.md` — *Where the files are*. |
| The web Store's own behaviour: in-browser search, the daily snapshot, the badges, what a card does not show. | `reference/online-catalogs.md`. |
| Package split for the kernel: `<flavour>` and `<flavour>-modules`, the third package on NVIDIA machines, `gpu-unlock`, `modeset=1`. | `reference/kernel.md` — *NVIDIA machines and gpu-unlock*. |
| Transparent huge pages and the BFQ queue discipline, readable from a running machine. | `reference/kernel.md` — *Kernel tuning*. |
| Five questions people actually ask: software the Store hides, where settings live and how to start over, the firewall, a dying disk, the boot menu. | `reference/faq.md`. |
| A pointer from the update page to the repository reference. | `updating.md`. |

One planned page was dropped rather than written: **window management**. Tiling and floating
are already described in `desktop/settings.md#window-tiling`, the keys in
`reference/keyboard-shortcuts.md`, the workspace behaviour in `desktop/start-menu.md`, and
the accessibility side in `desktop/accessibility.md`. A fifth page saying the same thing
would only give it a second place to go stale.

## Screenshots still to take

Seven pages carry a `ScreenshotPlaceholder`, which draws the box, names the file and records
the size. Take the picture, put the file at the named path, move the caption into
`src/screenshot-captions.mjs`, and replace the placeholder with `<Screenshot name="…" />` in
both the English page and its Czech twin.

| File to write | Page | What to photograph |
| --- | --- | --- |
| `public/screenshots/applications-start.avif` | `desktop/applications` | The Start menu on a default install, showing the installed applications. |
| `public/screenshots/storage-disks.avif` | `desktop/storage` | Disks with a USB drive selected, its partition table visible and the menu over the drive open. |
| `public/screenshots/flatpak-application-page.avif` | `desktop/flatpak` | One application's Store page offering a packaged and a Flatpak copy, with the source menu open. |
| `public/screenshots/boot-menu.avif` | `reference/boot-and-recovery` | The UFLinux boot menu with its entries and the countdown. |
| `public/screenshots/bootsplash-spinner.avif` | `desktop/bootsplash` | The startup animation below a firmware logo, 960×540. |
| `public/screenshots/store-repositories-page.avif` | `reference/packages` | Manage → Repositories, with the APK and Flatpak sources and the last refresh of each. |
| `public/screenshots/downloads-page.avif` | `reference/releases` | The download page listing the images one release offers. |

Three more would be worth taking while the placeholders are being filled in, though no page
asks for them yet:

- `store-repository-unanswered` — a source marked as not refreshed, with its reason. The
  natural picture for *When a repository does not answer* in `desktop/software.md` and for the
  Store section of `reference/troubleshooting.md`.
- `polkit-prompt` — the authentication dialog during an install. `reference/security.md`
  describes it and nothing shows it.
- `settings-performance-boot-menu` — the boot-menu editor. It belongs on
  `reference/boot-and-recovery.md`, beside the placeholder above, once the menu itself has a
  picture.

The remaining pages without a picture are text by nature: the developer notes, the device
notes, the architectures, kernel, security, FAQ, memory-compression and command-line
references, the front pages and the 404 page. `reference/command-line.md` and
`reference/troubleshooting.md` can borrow the existing `terminal` and `system-information`
screenshots rather than wait for new ones.

## Still open, and not a writing job

- **The machine-made catalogs.** The new pages added several hundred strings to
  `po/uflinux-docs.pot`. Czech is written here by hand and is complete; the other 111
  catalogs are refreshed out of band, so until that refresh runs the new pages render in
  English with the usual notice, are marked `noindex` and stay out of the sitemap. That is
  the designed behaviour, not a fault. `scripts/assert-catalog.mjs` now measures a thin
  catalog against the fullest one rather than against an absolute share, precisely so a
  documentation push may run ahead of the machine refresh without failing.
- **37 Czech pages do not mirror their English source segment for segment.** They are older
  pages whose Czech version was written as its own text — sometimes shorter, sometimes with
  a paragraph reordered — so the pairing in `scripts/localize.mjs` cannot lift Czech prose
  out of them and those strings stay in the catalog from the last manual pass. Every page
  written since December 2026 does pair. `node scripts/localize.mjs --extract --import-czech`
  prints the list; re-aligning a page means giving its Czech twin the same headings, bold
  words and links in the same order, which also lets the build check it.
- **`scripts/page-pairs.mjs`** is the checker that finds those pages: run it and it prints one
  line per drifted pair, with the segment counts. It is a development tool, not part of the
  build, because drift is a choice rather than an error.

## How the site is now covered

Every page in `sidebar.mjs` has an English and a Czech source file, and every page in
`src/content/docs/` is in the sidebar. The desktop, the installer, the Store, the packager,
the kernel, the boot chain, the flatpak sources and the contributor notes are each described
somewhere a user can reach from the navigation, in both languages this repository writes.
