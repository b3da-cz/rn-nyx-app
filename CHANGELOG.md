# Changelog

## 0.41.69
- editor zpráv: oprava překrývání spodní lišty s ikonami klávesnicí na Androidu (ignorování záporného posunu status baru v celoobrazovkovém modalu a správný fallback při zpožděné pozici klávesnice, PR #21)

## 0.41.68
- diskuze: dorovnání pozice scrollu na horní hranu hlavičky prvního nepřečteného příspěvku po dokončení layoutu příspěvků nad ním (otevření klubu, skok na nepřečtené a dotažení novějších příspěvků)
- diskuze: zpřesnění odhadu výšek příspěvků (škálování `lineHeight` v Markdownu podle `fontScale`, měření bloků kódu v monospace fontu, spoilery a tučná hlavička tabulek v Markdownu, minimální výška hlavičky příspěvku při menším písmu a odstranění zdvojeného spodního odsazení u Markdown/obrázkových příspěvků)

## 0.41.67
- inzeráty: parsování dat primárně z `content_raw` s fallbackem na nové HTML karty tržiště (oprava `error: not parsed`) a izolace chyb parseru po jednotlivých příspěvcích
- správa práv klubu: podpora nového HTML logu změn (`diff-removed`, `diff-added`, `icon-minus-circled`, `icon-plus-circled`, `icon-trash`)
- žádosti o založení klubu a YouTube embedy: úprava čištění nového HTML řádku hlasování a atributu `data-embed-type`

## 0.41.66
- záložka Události: lokální řazení událostí podle začátku akce při filtru „blížící se“, aby datumové hlavičky a pořadí akcí navazovaly chronologicky

## 0.41.65
- záložka Události: zobrazení hlaviček sekcí s datem (např. `pátek 18.12.2026`) podle začátku akce
- detail události: oprava nepřesného odscrollování po návratu z galerie započtením výšky hlavičky s popisem akce a docházkou
- diskuze: přesnější odhad a měření výšek příspěvků (včetně formátovaného/neformátovaného markdownu a běžných příspěvků) a dorovnání pozice po návratu z galerie

## 0.41.64
- přesun pevných stylů piktogramů jídla, chybového zobrazení, diskuzí a nastavení cache

## 0.41.63
- přesun pevných stylů připomínek, uživatelských ikon, kvót Lumo a knihovny asistenta

## 0.41.62
- přesun pevných stylů přepínače typu vyhledávání a tlačítka filtru přečtených diskuzí

## 0.41.61
- přesun pevných stylů dialogu systémového promptu

## 0.41.60
- přesun pevných stylů ovládacích řádků formulářů asistenta

## 0.41.59
- přesun pevných stylů hlaviček sekcí a řádků diskuzí

## 0.41.58
- přesun pevných stylů odpovědí v oznámeních a detailu hodnocení příspěvků

## 0.41.57
- přesun pevných stylů nastavení motivu do společného souboru nastavení

## 0.41.56
- přesun pevných stylů filtru událostí a sdílených rozměrů panelu

## 0.41.55
- přesun pevných stylů panelů filtrů diskuzí a hodnocení a dialogu nastavení filtrů

## 0.41.54
- přesun pevných stylů náhledu sdíleného obsahu a sjednocení zarovnání řádku souboru

## 0.41.53
- přesun pevných stylů výběru cíle sdílení a vyhledávání klubu

## 0.41.52
- přesun pevných stylů vlastního seznamu připomínek a dialogu pro výběr cíle

## 0.41.51
- přesun pevných stylů dialogu hodnocení a obrazovky podpory vývoje

## 0.41.50
- přesun pevných stylů tlačítka pro mazání dvojím klepnutím

## 0.41.49
- přesun pevných stylů nastavení ripple efektu a jeho animovaného překryvu

## 0.41.48
- přesun pevných stylů textu příspěvků a dialogu spoileru

## 0.41.47
- přesun pevných stylů vykreslování Markdownu včetně tabulek a bloků kódu

## 0.41.46
- přesun pevných stylů inzerátu a tlačítka pro hod kostkou

## 0.41.45
- přesun pevných stylů těla příspěvku a přepínače Markdownu

## 0.41.44
- přesun pevných stylů rozbalovací navigační lišty a odznaků nepřečtené pošty a oznámení

## 0.41.43
- přesun pevných stylů překryvu pro skrytí obsahu a odemykání aplikace

## 0.41.42
- přesun pevných stylů obrázků v příspěvcích a jejich indikátoru načítání

## 0.41.41
- přesun pevných stylů celoobrazovkového prohlížeče obrázků

## 0.41.40
- přesun pevných stylů indikátoru načítání a oprava typů jeho rozměrů

## 0.41.39
- přesun pevných stylů navigační hlavičky a oprava typu maximální šířky akcí

## 0.41.38
- přesun pevných stylů sdíleného vyhledávacího pole

## 0.41.37
- přesun pevných stylů obrazovky O aplikaci

## 0.41.36
- přesun pevných stylů pruhu zakoupených položek podpory

## 0.41.35
- přesun pevných stylů profilu a jeho akcí

## 0.41.34
- sdílené pevné styly prohlížeče souborů a zdrojového kódu

## 0.41.33
- sdílené pevné styly vložených videí, náhledů YouTube a bloků kódu

## 0.41.32
- přesun pevných stylů hlaviček příspěvků a jejich akcí

## 0.41.31
- přesun pevných stylů přihlašovací obrazovky

## 0.41.30
- přesun pevných stylů sdíleného ukazatele načítání

## 0.41.29
- přesun pevných stylů úvodního průvodce gesty

## 0.41.28
- přesun pevných stylů odpovědí a formátovaného textu v anketách

## 0.41.27
- přesun pevných stylů polí a hlasovacích tlačítek v žádostech o založení diskuse

## 0.41.26
- přesun pevných stylů dialogů pro úpravu práv a přidání uživatele do diskuse

## 0.41.25
- přesun pevných stylů tabulky práv a historie změn v diskusích

## 0.41.24
- přesun pevných stylů seznamu a detailu poznámek

## 0.41.23
- sdílené pevné styly editoru poznámek a formuláře pro vytvoření události

## 0.41.22
- přesun pevných stylů obrazovky seznamu událostí a časové osy

## 0.41.21
- přesun pevných stylů detailu události a dialogu účastníků

## 0.41.20
- přesun pevných stylů řádků událostí v seznamu a na časové ose

## 0.41.19
- přesun pevných stylů dialogu editoru zpráv, vstupních polí a plovoucího tlačítka

## 0.41.18
- přesun pevných stylů spodní lišty editoru zpráv a rozbalených voleb příloh

## 0.41.17
- přesun pevných stylů náhledu sdíleného obsahu a ovládání příloh v editoru zpráv

## 0.41.16
- přesun pevných stylů přehledu kvót Lumo a souvisejících prvků v nastavení asistenta

## 0.41.15
- přesun pevných stylů hlavní obrazovky asistenta, lišty akcí a překryvu pro výběr příspěvků

## 0.41.14
- přesun pevných stylů pole dotazu, výběru příspěvků a akčních tlačítek ve formuláři asistenta

## 0.41.13
- přesun pevných stylů lišty akcí u výsledku asistenta, odpočtu do smazání a panelu úvahy

## 0.41.12
- sjednocení pevných stylů seznamu v knihovně asistenta a karet výsledků a běžících úloh

## 0.41.11
- přesun pevných stylů výběru a náhledu příspěvků pro asistenta

## 0.41.10
- přesun pevných stylů dialogů pro výběr modelu, systémový prompt a šablony asistenta

## 0.41.9
- sjednocení pevných stylů dialogů pro výběr cíle sdílení a upomínky včetně výběru klubu

## 0.41.8
- přesun pevných stylů záložek, historie, řádků diskuzí, záhlaví sekcí a přepínače hledání

## 0.41.7
- sjednocení pevných stylů seznamů pošty, vyhledávání, posledních příspěvků, oznámení a upomínek

## 0.41.6
- přesun pevných stylů detailu hodnocení, oznámení, avatarů a uživatelských řádků

## 0.41.5
- výzva k hodnocení se poprvé zobrazí po 7 dnech od instalace a dodržuje původní interval i po aktualizaci nebo odhlášení
- přesun pevných stylů výzvy k hodnocení a obrazovky podpory

## 0.41.4
- přesun pevných stylů filtru událostí a ovládacích prvků knihovny asistenta

## 0.41.3
- přesun pevných stylů v dialogu filtrů a na lištách filtrů diskuzí a hodnocení

## 0.41.2
- přesun stylů přehledu a detailu cache a sjednocení layoutu řádků s přepínačem a výběrem

## 0.41.1
- přesun pevných stylů v nastavení vzhledu a sjednocení opakovaných stylů řádků v hlavním nastavení

## 0.41.0
- v nastavení vzhledu lze vypnout ripple na obrázcích, nastavit rychlost efektu a jeho krytí od 5 do 50 %

## 0.40.13
- start aplikace bez záznamu přihlášení vyčistí data předchozího účtu včetně konceptů
- oznámení o nové zprávě otevře souhrnnou poštu a obnoví její obsah
- prázdná historie při výpadku sítě načte diskovou cache i po předchozím úspěšném dotazu
- časová osa zobrazí dostupné události i při výpadku jednoho z dotazů
- detail události se uvolní z paměti po zavření poslední obrazovky dané diskuse

## 0.40.12
- oprava kompletního ukládání a obnovy cache diskuzí (výšky příspěvků, rozměry obrázků, velikosti souborů a záhlaví):
  - `LayoutHelper.ts` / `imageDownload.ts`: přeskočení síťového zjišťování velikosti souboru (`fetchImageByteLength`) a emitování loaderu `bytes` i v druhém průchodu `applyImageDownloadPolicy`, pokud je `img.byteLength > 0` již obnoveno z cache; odstranění falešného započítávání ~512 B režie na obrázek při offline selhání nebo paměťovém zásahu
  - `discussionCache.ts` / `Parser.ts`: předání `imageDownloadMaxKb` do `applyCachedLayouts`, díky čemuž se u příspěvků s přeskočenými obrázky (`skipDownload: true`, `3:2` placeholder) a u inzerátů (`advertisement`) plně obnoví uložená výška příspěvku (`height`, `imagesHeight`, `codeBlockHeights`) bez opakovaného spouštění kroků `cache`, `bytes`, `sizes` a `layout`
  - `discussionCache.ts`: zachování nacachovaných příspěvků při rotaci klíčů stránek a ochrana příspěvků záhlaví (`header`), nástěnky (`board`) a aktuální stránky při ořezu na `MAX_CACHED_POSTS_PER_CLUB`
  - `DiscussionView.tsx` / `Storage.ts`: průběžné ukládání upravených výšek příspěvků (`onPostHeight`) a rozbalených obrázků (`revealPostImageNow`) zpět do cache; udržování `lastSavedClubMap` v LRU pořadí pro nejnovější kluby

## 0.40.11
- oprava zablokování Android BackHandleru po otevření a zavření dialogu docházky na detailu události:
  - oprava úniku listeneru v `react-native-paper` (`Modal.tsx` patch): `handleBack` již nespotřebovává hardwarové tlačítko zpět, pokud dialog není viditelný nebo renderovaný (`!visibleRef.current || !rendered`); animace `hideModal` již po svém dokončení chybně nespouští `showModal()`; na unmount komponenty je zaveden explicitní úklid odběru přes `isMountedRef`
  - oprava `EventDetailComponent.tsx`: `AttendeesDialog` ponechává `<Portal><Dialog visible={visible}>` namontovaný pro plynulý zánik animací bez předčasného unmountu

## 0.40.10
- oprava ukládání a obnovování výšky layoutu příspěvků z cache v `LayoutHelper.ts`: obnovení přiřazení vypočtené výšky do `post.parsed.height` v `getBlockSizes`, které bylo opomenuto při refaktoringu v 0.40.9; příspěvky se nyní opět správně ukládají do cache a při návratu do diskuze se jejich layout obnoví okamžitě bez nutnosti nového měření
- zamezení zbytečného opětovného stahování hlaviček velikostí obrázků (`bytes` loader): pokud je `img.byteLength` již známo (z mezipaměti příspěvků), neprovádí se redundantní síťový HTTP HEAD request
- oprava testu limitu `MAX_CACHED_POSTS_PER_CLUB` v `__tests__/discussion-cache-test.ts`

## 0.40.9
- zrychlení měření layoutu diskuzí (LayoutHelper.ts): dávkové měření textů příspěvků (rnTextSize.flatHeights) v jediném nativním volání přes bridge pro celou dávku a lineární O(N) výpočet kumulativních offsetů bez zbytečných alokací

## 0.40.8
- odstranění zbytečného NetworkProvider (react-native-offline) v App.tsx: eliminace periodických síťových HEAD požadavků na pozadí pro úsporu baterie, dat a systémových prostředků

## 0.40.7
- optimalizace re-renderů kořene: memoizace theme a hodnoty MainContext.Provider (useMemo) v App.tsx, zamezení kaskádového přerenderování celé stromové hierarchie a komponent závislých na kontextu při změnách lokálního stavu v kořenu

## 0.40.6
- oprava úniků listenerů a chybějících závislostí v useEffect:
  - App.tsx: doplnění prázdného pole závislostí [] do useEffect pro Linking a bezpečné odregistrování subscription.remove() namísto dříve neustálého přeregistrovávání listeneru při každém renderu kořene
  - Router.tsx: doplnění dependency array [] a stabilních referencí (themeRef, nyxRef, refsRef) pro FCM notifikace a LLM listener, zamezení cyklického rušení a znovuvytváření nativních listenerů
  - UnreadContext.tsx: správné odhlášení odběru nyx.api.onContextUpdate v componentWillUnmount přes observer.unsubscribe()

## 0.40.5
- optimalizace FlatListu a vykreslování diskuzí: zavedení virtualizace (removeClippedSubviews na Androidu, zmenšení windowSize z 21 na 7 obrazovek, dávkování renderu), zúžení extraData a stabilizace callbacků v renderItem pro zamezení zbytečného přerenderování příspěvků
- deterministické klíče v PostComponent: nahrazení náhodných UUID klíčů stabilními identifikátory textových i layoutových bloků umožňující hladkou reconciliaci React stromu namísto destrukce a znovuvytváření nativních Text prvků
- Storage: ořezání dirty-checking paměťové mapy naposledy zapsaných klubů na 50 referencí

## 0.40.4
- optimalizace paměti a odstranění postupného zpomalování aplikace (Hermes GC lag): zavedení pevných limitů pro paměťovou cache diskuzí (max 200 příspěvků a 10 stránek na klub s automatickým LRU odmazáváním neaktivních příspěvků a ořezáním mapy klubů v úložišti na 100 položek)

## 0.40.3
- optimalizace paměti a odstranění prodlev v diskuzích: podmíněné renderování dialogů přes `<Portal>` (RatingDetailDialogComponent, SpoilerComponent a AttendeesDialog) pouze při jejich aktivním otevření namísto stovek trvale přítomných skrytých overlayů v kořenovém stromu

## 0.40.2
- oprava chyby Proton Lumo ("Request rejected by policy" / 403 blocked_by_policy): doplnění `lumo: { client_type: 'frontend' }` do těla požadavků pro streaming i fallback

## 0.40.1
- okamžitá synchronizace barvy stavového řádku (StatusBar), navigační hlavičky a dolní lišty gest při přepnutí světlého/tmavého režimu přímo na obrazovce nastavení vzhledu
- plná reaktivita motivu vzhledu v celé aplikaci (ProfileView, BookmarksView, HistoryView, MailView, NotificationsView, LastPostsView a mezery mezi řádky diskuzí) okamžitě po úpravě bez nutnosti restartu aplikace
- oprava chyby sestavení (odstranění nepodporovaného TypeScript declare modifikátoru v ThemeView)
- obnovení plně transparentní Barvy D (transparent bez výplně na řádcích diskuzí a bezpečné fallbacky na barvu karty pro dialogy)
- oprava pozice FAB tlačítka na záložce Vlastních upomínek: odstranění zdvojeného zdvihu nad záložkovou lištou a přesné sjednocení výšky s FAB tlačítkem v klubech a poště
- posun dialogu pro vytvoření nového seznamu upomínek výše nad softwarovou klávesnici pro nerušenou viditelnost vstupního pole i tlačítek

## 0.40.0
- přepracování motivů vzhledu: okamžitá synchronizace náhledu i horních ovládacích prvků (výběr motivu, písma, odsazení a barev) v nastavení vzhledu bez prodlev a zbytečného přerenderování aplikace při každé úpravě
- oprava světlého a tmavého režimu (odstranění hardcodovaného `dark: true` v `createTheme` pro eliminaci černého textu na tmavém pozadí)
- sjednocení dialogu pro přidání do upomínek i dialogu pro vytvoření nového seznamu s dialogem sdílení (ostré rohy, nativní textový řádek s vymazáním, řádky na celou šířku dialogu bez bočních okrajů, sladěná velikost hlavičky a akcí)
- horní navigační záložky v Upomínkách sladěny se stylem segmentovaných přepínačů (výrazná aktivní záložka, tmavší neaktivní záložky, sjednocené ohraničení s primárním levým akcentem, bez zaoblení)
- seznam vlastních upomínek na celou šířku bez bočních okrajů a zaoblení, odstranění tlačítka smazání z řádku
- v detailu vlastního seznamu v záhlaví doplněno zobrazení počtu příspěvků a dvoudotykové smazání celého seznamu (DoubleTapDeleteButton s ikonami koše a potvrzení)
- podpora vlastních offline seznamů upomínek s možností uložení z pošty i diskuzí
- barevné odlišení zvonečku na hlavičce příspěvku: primární barva pro serverové upomínky Nyxu, sekundární barva pro vlastní offline seznamy
- klepnutí na aktivní zvoneček odebere příspěvek z upomínek / vlastních seznamů

## 0.39.9
- oprava sčítání objemu síťových dat při načítání diskuze (průběžné kumulativní sčítání napříč všemi dávkami načítání i hlavičkou bez resetu souhrnu na nulu)
- odstranění problematických LayoutAnimation přechodů z progress panelu načítání, pošty a upomínek (oprava náhodného ztmavování a zasekávání průhlednosti textu na Androidu)

## 0.39.8
- úsporné zjišťování rozměrů obrázků přes HTTP Range požadavky (stažení pouze úvodních kilobajtů namísto stahování celého souboru pro PNG, JPEG, WebP, GIF, BMP, AVIF a SVG) s automatickým fallbackem

## 0.39.7
- zobrazení objemu dat přenesených po síti při načítání klubu v souhrnném progress panelu (v kB / MB na 3 desetinná místa, bez započtení položek z mezipaměti)
- sjednocení animace načítání obrázku v galerii na pulzující tečky shodné s příspěvky

## 0.39.6
- nastavení vlastních timeoutů (v ms) pro stahování a zjišťování velikosti a rozměrů obrázků v Nastavení médií

## 0.39.5
- nová volba „Zaplnit kontext“ v časovém filtru asistenta (automaticky natáhne od aktuálního okamžiku do minulosti tolik příspěvků, kolik se vejde do kontextu zvoleného modelu)
- zapamatování naposledy zvoleného časového filtru pro každý klub zvlášť
- automatické načtení příspěvků odpovídajících vybranému časovému rozsahu při příchodu na obrazovku asistenta
- zapamatování naposledy použitého zadání (promptu) v asistentu pro každý klub zvlášť
- zachování promptu po odeslání dotazu i při požadavku na nový dotaz (žádné automatické mazání)

## 0.39.4
- podpora modelů Proton Lumo: Lumo Lite (250 RPD), Lumo Max (50 RPD) a Apertus 15 (Swiss AI, 500 RPD)
- samostatné sledování a limity kvót (RPD / RPM) pro jednotlivé modely Protonu
- možnost přepínání Proton modelů přímo kliknutím na lištu asistenta i v Nastavení
- rozdělení dialogu výběru modelů do kategorií (Proton, Oblíbené, Vše)
- zobrazení stavu a limitů RPD u Proton modelů v dialogu výběru modelu (u jiných než Proton modelů se kvóty nezobrazují)
- oddělení mezipaměti modelů pro Proton Lumo od OpenRouteru a zamezení nechtěnému odeslání nepodporovaných modelů na Proton API

## 0.39.3
- oprava otevírání textových souborů a příloh (.md apod.) v diskuzních klubech (předání názvu souboru z popisku odkazu v MarkdownViewComponent pro zobrazení dialogu Stáhnout / Otevřít stejně jako v poště)

## 0.39.2
- oprava resetu lokálního unreadu při návštěvě klubu v offline režimu (znovunačtení ze surových dat/cache po návratu na seznamy Sledovaných a Historie, odstranění badge a obnova původního serverového stavu)

## 0.39.1
- oprava zachování lokálních záložek a nepřečtených příspěvků po restartu aplikace (automatická synchronní i asynchronní rehydratace ze storage při startu aplikace a před načtením seznamů)

## 0.39.0
- lokální nastavení posledního přečteného příspěvku (záložka v hlavičce příspěvku)
- možnost zapnout/vypnout v Nastavení > Čtení (výchozí: zapnuto)
- v diskuzích se za tlačítko upomínky přidá tlačítko se záložkou, které lokálně uloží pozici posledního přečteného příspěvku a počet lokálně nepřečtených příspěvků
- pozice se uchová do příští návštěvy diskuze, kdy se spotřebuje a diskuze se otevře u označeného příspěvku (další návštěvy se pak berou opět ze serveru, pokud uživatel nenastaví záložku znovu)
- v seznamech Sledovaných a Historie se u klubu s lokální záložkou zobrazí vpravo ikona záložky s počtem lokálně nepřečtených příspěvků (vedle případných nových nepřečtených příspěvků ze serveru)
- oprava rozměrů a šířky náhledů obrázků v klubech (ignorování zástupných rozměrů 3:2 z cache, přepočet skutečného poměru stran po dekódování obrázku a plná šířka u formátovaných příspěvků)

## 0.38.0
- Historie a Záložky se po návratu z diskuze obnoví hned, bez čekání na vypršení intervalu
- globální časové razítko `lastDiscussionViewedAt` v MainContext.refs
- řádky diskuzí a hlavičky sekcí se nepřekreslují, když se jejich data nezměnila (React.memo)
- seznamy (Historie, Záložky, Poslední příspěvky, Pošta, Oznámení, Profil) si pamatují čas posledního načtení a při návratu na záložku do 60 sekund data znovu nenačítají
- swipe mezi záložkami pozastaví načítání a přípravu dat až do konce přechodu (InteractionManager handle se uvolní i při přerušeném gestu)
- v Profilu, Posledních příspěvcích a Oznámeních se odhlašovací funkce navigace uvolní při zavření obrazovky
- akce u řádků Historie a Záložek jsou stabilní, obnovení se vynutí přes refresh, drobné úpravy hlaviček sekcí v Záložkách
- aktualizace stavu v HistoryView a BookmarksView je chráněná proti odmountovaným komponentám

## 0.37.0
- integrace vysoce výkonného lokálního úložiště MMKV (react-native-mmkv) s automatickou migrací z AsyncStorage a transparentním fallbackem
- optimalizace diskové cache diskuzí: selektivní načítání konkrétního klubu bez nutnosti parsování celé databáze klubů
- dirty-checking při zápisu cache diskuzí zamezuje zbytečné serializaci a zápisům nezměněných klubů

## 0.36.2
- plynulý swipe mezi záložkami v navigaci bez záseků (odložení načítání a přípravy dat na dokončení přechodu přes InteractionManager)
- optimalizace zobrazení záložek (Bookmarks) bez trhání rozvržení během gesta
- oprava odemknutí swipu v navigaci po otevření akčního menu v hlavičce příspěvku (navigace se odemkne po uvolnění tažení)
- odstranění nadbytečného překreslování kořenového navigátoru při dotyku na hlavičku příspěvku

## 0.36.1
- oprava zablokování dotyků v diskuzi na pozici scrollu 0 (při otevření nebo posunutí úplně nahoru)
- swipe na hlavičce příspěvku má přednost před přepínáním záložek ve ViewPageru navigace
- vnořený horizontální scroll (tabulky v markdownu, kódové bloky, obrázky inzerátů) má přednost před přepínáním záložek v navigaci

## 0.36.0
- upomínky, pošta, události a oznámení se po otevření hned zobrazí z cache a pak se doplní z nového stažení
- smazaný příspěvek zmizí, u oznámení se navíc aktualizuje počet odpovědí a hodnocení, změněný popis události, účastníci, inzerát, nástěnka a hlavička se překreslí
- v nastavení cache jsou nad kluby samostatné řádky pro smazání událostí, upomínek, pošty a oznámení

## 0.35.21
- při vypnutém posouvání hlavičky má řádek tlačítek stejnou výšku jako hlavička, takže se text příspěvku po kliknutí neposune

## 0.35.20
- cache diskuze si nechává příspěvky ze starších návštěv a při novém stažení stránky odebere jen ty, které v ní už nejsou

## 0.35.19
- ve formátovaném příspěvku zůstane blok kódu, třeba Mermaid, na svém místě mezi textem

## 0.35.18
- příspěvek s Markdownem se zobrazí naformátovaný, v rohu textu je přepínač na zdroj
- v nastavení čtení je přepínač Formátovat Markdown v příspěvcích, ve výchozím stavu zapnutý

## 0.35.17
- ve formátovaném náhledu markdownu a kódu se při přepínání hledání pohled posune na aktivní výskyt
- výchozí prompt asistenta chce datum dd.mm.yyyy, čas 24h a na začátku nadpis s klubem, id a rozsahem příspěvků

## 0.35.16
- v markdownu se odkazy, tučné písmo, kurzíva a kód v buňkách tabulky vykreslí stejně jako v textu

## 0.35.15
- oprava zamykání otiskem prstu: odstraněn příznak ignorování po odemknutí, který občas vynechával zamknutí po návratu z webového prohlížeče

## 0.35.14
- výběr příspěvků pro asistenta načte při otevření obsah jen pro prvních 100 řádků a zbytek jako prázdné skořápky, data do nich doplňuje až při scrollu
- seznam má předem fixní výšku řádků (getItemLayout) a při načítání neposkakuje ani nezasekává telefon

## 0.35.13
- ve výběru příspěvků pro asistenta se novější příspěvky zobrazují nahoře
- při chybě překročení kontextového okna modelu se místo tlačítka opakovat nabídne ořezání starších příspěvků pro vejití do kontextu

## 0.35.12
- v hlavičce výběru příspěvků pro asistenta se zobrazuje poměr vybraných ku všem
- do výběru období přibyly další volby (2 a 3 týdny, 1, 3 a 6 měsíců, 1 rok)
- rozbalovací nabídka výběru období je při větším počtu položek scrollovatelná

## 0.35.11
- u Proton Lumo ukazuje řádek modelu vyčerpání RPD v závorkách a spodní border progress bar

## 0.35.10
- náhled příspěvku v asistentovi se otevře z paměti nebo načte přes stránkování diskuze

## 0.35.9
- ve výběru příspěvků checkbox přepne jen ten řádek a neposune okno
- za jménem je začátek textu, čas zůstává u checkboxu a svislítko před časem je jen když text doběhne až k němu
- klepnutí na avatar nebo jméno otevře vycentrovaný náhled toho příspěvku

## 0.35.8
- šablony asistenta jdou seřadit tažením a nová šablona je vždy první
- nalezené příspěvky jdou vybrat po dnech a odesílá se jen ten výběr
- zúžení období už nepošle dřív načtené příspěvky mimo rozsah

## 0.35.7
- připojení Proton Lumo je výchozí a asistent jede bez API klíče, model je pevně Lumo
- v nastavení jsou limity 500 požadavků za den a 20 za minutu, denní počítadlo se nuluje o půlnoci

## 0.35.6
- ve výběru modelu je v hlavičce tlačítko pro znovunačtení seznamu z API

## 0.35.5
- v anketě se vykreslí HTML, takže obrázek v instrukcích nebo odpovědi je vidět
- delší odpověď se neořízne a řádek vyroste
- rámečky hlasování a odpovědí jsou hranaté
- po skončení ankety je tlačítko hlasování vypnuté

## 0.35.4
- karta úvahy drží za úchyt pod prstem a je o kousek vyšší

## 0.35.3
- karta úvahy jde scrollovat a za horní úchyt zvětšit, zmenšit nebo stáhnout pryč
- dokud úvaha v asistentu přibývá a karta je zavřená, tlačítko za názvem pulzuje tečkami

## 0.35.2
- při automatickém scrollování odpovědi raw, kopírovat a nový dotaz sedí nad spodním okrajem

## 0.35.1
- během odpovědi asistenta se pohled drží na konci, dokud uživatel nevyjede kousek nahoru
- po dopsání odpovědi pohled zůstane tam, kde uživatel čte

## 0.35.0
- odpověď asistenta přichází po částech a formátuje se až po uzavření tagu
- úvaha modelu je zvlášť, otevře se kartou zespoda

## 0.34.3
- dev build se na ploše jmenuje Nnn [dev]

## 0.34.2
- Google Play tester po zadání jména uvidí pole pro token a přihlásí se až tím zadaným tokenem
- pole pro token se ukáže jen u přesného testovacího jména

## 0.34.1
- přezdívky v odpovědi asistenta se vrátí i když model zahodí předponu USER_
- v nastavení jde v cache držet až 1000 posledních klubů

## 0.34.0
- asistent umí vedle OpenRouteru vlastní OpenAI endpoint a klíč
- po zadání adresy a klíče se model vybírá stejně jako u OpenRouteru
- adresa může být i http, třeba model v místní síti
- při psaní adresy a klíče v nastavení pole nezůstane pod klávesnicí

## 0.33.4
- rozbalená navigace nechá pod poslední položkou místo, aby nezůstala pod systémovou lištou

## 0.33.3
- v O aplikaci jde seznam doscrollovat až na poslední jméno

## 0.33.2
- souhrn v klubu s nenulovým časem smazání nejde kopírovat ani označit
- dokud je takový rozbalený souhrn na obrazovce, jsou vypnuté screenshoty; po skrytí platí zase nastavení ochrany

## 0.33.1
- tlačítko nové zprávy v mailu zůstává dole jako v diskuzi

## 0.33.0
- rozepsaná zpráva v klubu zůstane po vypnutí aplikace, v každém klubu zvlášť
- v mailu se text vrátí po zadání stejné přezdívky
- odeslání nebo vymazání textu ten koncept smaže

## 0.32.0
- asistent v klubu čte ze záhlaví, kdo ho smí spustit a za jak dlouho se výsledek smaže
- když na agenta nemáš právo, odeslání je vypnuté a vyskočí hláška
- čas smazání je v záhlaví červeně, role taky, pokud na ni nemáš právo
- výsledek s časem smazání má odpočet a po vypršení zmizí z knihovny
- přezdívky se do modelu posílají anonymně a v odpovědi se vrátí
- příspěvky s [agents:ignore] se vynechají a jejich počet je červeně u nalezených příspěvků

## 0.31.5
- nastavení při změně už neblikne a neskočí nahoru, když je odscrollované

## 0.31.4
- notifikace o načtení z mezipaměti se zobrazí pouze při chybě sítě, ne při běžném online načtení

## 0.31.3
- offline se načtou uložené příspěvky klubu i při nesouladu čísla stránky či změně naposledy viděného příspěvku
- spolehlivý přechod na nejnovější příspěvky z cache, když konkrétní starší offset není uložen

## 0.31.2
- kluby se ukládají v mezipaměti odděleně, takže velká cache nenarazí na limit Android CursorWindow
- historie a záložky se při prázdném nebo přečteném stavu nepřemažou
- limit velikosti AsyncStorage na Androidu je navýšen na 50 MB
- dočasná chyba čtení z úložiště nepřepíše data prázdnou mezipamětí
- seznam uložených klubů v nastavení používá FlatList a je spolehlivě scrollovatelný


## 0.31.1
- cache se už nesmaže, když se klub, historie a záložky zapisují najednou
- historie a záložky se ukážou hned a ukládají se odděleně od klubů
- klub se načte, i když se zrovna zapisuje seznam
- poškozené čtení cache nezablokuje další ukládání

## 0.31.0
- cache klubů ukládá příspěvky, rozměry a velikosti obrázků a výšku textu
- v nastavení jde cache zapnout a zvolit počet posledních klubů, výchozí je 30
- online se načtený klub vždy aktualizuje, offline se berou uložené stránky
- poslední historie a záložky zůstanou, aby se do klubu dalo dostat offline
- u chyby spojení je jedna hláška a při cache i věta, že jde o poslední známý stav
- nastavení ukazuje velikost a obsah cache a dialog se seznamem klubů
- klub i celá cache se mažou dvojitým klepnutím

## 0.30.4
- na konci klubu se po prázdné stránce starších příspěvků ukáže začátek klubu
- nová instalace má všude celkový průběh načítání

## 0.30.3
- donačtení klubu přepočítá jen nové příspěvky, ne celý zobrazený seznam
- průběh načítání je detailní, nebo nic (obyčejný spinner)
- při otevření a při donačtení v klubu mají vlastní volbu
- oznámení, upomínky, poslední, pošta a hledání mají společnou volbu

## 0.30.2
- řádky průběhu jsou hranaté karty stejné výšky a popisky jsou bílé
- u celkového načítání je název a procenta tučně
- ceny na podpoře vývoje mají hranaté rohy
- nastavení je v sekcích na kartách
- hlavička sekce jde sbalit, zavřená má plus a stav si aplikace pamatuje

## 0.30.1
- v obecném nastavení jde zapnout průběh načítání
- při otevření a při donačtení v klubu jde zvolit vypnuto, celkový, nebo detailní
- výchozí je zapnuto, při otevření detailní a v klubu celkový

## 0.30.0
- při načítání klubu, příspěvků, pošty, upomínek, hledání a oznámení je nahoře průběh prefetchu
- řádky přibývají podle kroku: request, mezipaměť, velikost souboru, rozměry a výška příspěvků
- nahoře je celkový průběh, pod řádky spinner ve zbylém místě
- měření velikosti souboru se po 8 s vzdá, aby jeden request nezastavil načtení

## 0.29.1
- hledaná fráze v příspěvku má sytější podklad jako vybraná shoda a zůstává kurzívou

## 0.29.0
- hledání přepíná vše, kluby, inzeráty, události, uživatele a příspěvky
- nadpisy sekcí jsou jen u vše, ostatní druhy jsou obyčejný seznam
- příspěvky jsou celé; text otevře diskuzi, odkazy a obrázky fungují
- hledaná fráze v příspěvku má podklad jako jinde, ne kurzívu z API
- klepnutí na uživatele otevře poštu s předvyplněným jménem
- odhlášení z notifikací posílá identifikátor aplikace

## 0.28.1
- hlas pro a hlas proti jsou vedle sebe
- u tlačítek je ikona palce, rohy zůstávají hranaté

## 0.28.0
- žádost o nový klub má hlas pro a hlas proti
- tlačítka jsou přes celou šířku, bez zaoblení, jako hod kostkou

## 0.27.6
- veřejná poznámka má v seznamu ikonu glóbu
- datum a ikona zámku nebo glóbu jsou ve sloupcích pod sebou

## 0.27.5
- hledání má společné pole: vlevo lupa, vpravo křížek, když je v něm text
- stejné pole je u seznamu poznámek, prohlížeče souborů, knihovny asistenta a vyhledávání

## 0.27.4
- u veřejné poznámky ve FAB není odkaz na čtečku
- sdílení se jmenuje Share - standard a Share - reader
- nad seznamem je hledání, které hned filtruje názvy a skryje prázdné kategorie

## 0.27.3
- seznam poznámek bere kategorie z API a ukazuje je jako sekce
- nezařazené poznámky jsou až pod ostatními kategoriemi
- veřejná poznámka má vlevo primary border, soukromá zámek a název na 90 %
- v řádku je datum poslední změny

## 0.27.2
- v detailu záznamu jsou vytvořeno a poslední změna vpravo v hlavičce
- druhý pruh s názvem a časy je pryč
- záložky, hledání a obsah jdou přes celou šířku

## 0.27.1
- detail záznamu ukazuje vytvořeno i poslední změnu
- text jde označit; markdown, js, json, csv a log se zobrazí jako soubor, včetně raw
- pod FAB úpravy je kopie obsahu a odkazy na standardní zobrazení a čtečku

## 0.27.0
- v profilu je zápisník: seznam, detail a nový záznam
- nový záznam a úprava jdou přes web, čtení je v aplikaci

## 0.26.1
- v posledních příspěvcích je vedle přátel filtr hodnoceno mnou
- přátelé, hodnoceno mnou a minimum jdou jen zvlášť; přátelé mají přednost, pak hodnoceno mnou, pak minimum

## 0.26.0
- vypnuté video tagy u nahraných videí zůstanou vypnuté

## 0.25.1
- u nahraného souboru v dialogu zprávy jde přepnout vložení jako obrázek, nebo jako odkaz na soubor
- každý soubor začíná jako obrázek a přepíná se zvlášť

## 0.25.0
- textové soubory .md, .js, .json, .txt, .log a .csv se otevírají v aplikaci
- u odkazu na takový soubor je volba stáhnout, nebo otevřít
- z průzkumníka se soubor otevře přímo v prohlížeči
- prohlížeč má zdroj a formátované zobrazení, hledání s přechodem mezi výskyty a u markdownu tabulky

## 0.24.1
- v dialogu práv jde u uživatele nastavit počet dnů, od neomezeně po 999999

## 0.24.0
- zámek otiskem prstu, výchozí vypnuto; pod ním volba, za jak dlouho znovu chtít otisk
- zakrytí aplikace proti screenshotu a v přehledu aplikací, výchozí vypnuto

## 0.23.4
- odebrání v dialogu práv je červeně, druhé klepnutí má červený podklad a text s otazníkem
- v hlavičce dialogu je vlevo od jména avatar uživatele

## 0.23.3
- v dialogu práv jde uživatele odebrat, druhé klepnutí je jen fajfka

## 0.23.2
- ve FAB jsou práva nad statistikami
- hledání v právech je v hlavičce nad jmény, ve výpisu změn pod záložkami
- hledání ignoruje diakritiku a zvýrazní nalezenou frázi

## 0.23.1
- do práv diskuze lze přidat uživatele
- změna nástěnky se ve výpisu změn ukáže jako správa nástěnky

## 0.23.0
- práva diskuze z rozbaleného menu v diskuzi
- tabulka práv, úpravy v dialogu a výpis změn s datem u jména

## 0.22.11
- menu velikosti a kvality jpeg je nad dialogem zprávy

## 0.22.10
- změna systémového fontu nespouští znovu aktivitu
- karta rozbalené navigace se dá scrollovat, když se položky nevejdou
- hlavičky sekcí a volba velikosti jpeg se při velkém fontu neořezávají

## 0.22.9
- řádky diskuzí, přátel a hlavičky sekcí se při velkém systémovém fontu neořezávají
- výška příspěvku počítá systémové písmo přes SP, ne lineárně
- čísla v odznacích se se systémovým fontem nezvětšují

## 0.22.8
- příliš velký soubor hlásí in-app notifikace; pod 1 MB v kB, od 1 MB v MB na 3 desetinná místa
- počet nahraných souborů je nad ikonou souboru
- načtení novější stránky v klubu skočí na poslední příspěvek té stránky

## 0.22.7
- v obecném nastavení je přepínač video tagu u nahraných videí, výchozí je zapnuto
- příloha od 10 MB se nenahraje a ukáže se chyba s velikostí v kB

## 0.22.6
- nahrané video už nepřidá druhý přehrávač, v příspěvku zůstane jeden

## 0.22.5
- větší rozestupy mezi ikonami v patičce dialogu zprávy

## 0.22.4
- dialog zprávy se po zavření klávesnice už nerozšíří pod řadu ikon

## 0.22.3
- dialog zprávy sedí těsně nad klávesnicí a řada ikon je celá vidět
- nižší patička s ikonami

## 0.22.2
- dialog zprávy zůstane nad klávesnicí a nezmizí z displeje

## 0.22.1
- v diskuzi zůstanou příspěvky novější než poslední viděný z okamžiku otevření označené jako nepřečtené po celou dobu, co je diskuze otevřená

## 0.22.0
- sdílení textu a souborů (obrázky, videa, přílohy) z ostatních aplikací do Nyxu (do diskuzí i do pošty)
- sdílení obrázků z interní galerie aplikace přímo do pošty s automatickým nahráním přílohy
- dialog výběru cíle sdílení (diskuze / pošta) v designu aplikace s náhledem obsahu
- výběr diskuze se seznamem 5 naposledy navštívených klubů a vyhledáváním
- komprese a zmenšování sdílených obrázků podle nastavení v dialogu zprávy s ukládáním preferencí
- oprava zobrazení a překrývání FAB tlačítek mezi diskuzí a poštou
- oprava navigace do pošty ze sdílení i z in-app a systémových notifikací
- oprava lokalizační funkce t() na Hermes enginu a zamezení rekurzivního pádu chybového handleru

## 0.21.3
- zobrazení zakoupených položek podpory v profilu s odznáčky počtu kusů
- možnost volby jazyka aplikace v nastavení (Auto / Čeština / English)
- poděkování po nákupu přes in-app notifikaci se srdíčkem
- oprava pádu aplikace po nákupu při zobrazení in-app notifikace
- periodická 24h synchronizace zakoupených položek z Google Play

## 0.21.2
- vizuální odlišení nedostupných / nepotvrzených produktů v obrazovce podpory (snížená opacita, odstranění levého borderu, orientační cena se znakem ~)
- in-app notifikace s pulzující chybovou ikonou při klepnutí na položku nedostupnou v dané oblasti

## 0.21.1
- sjednocení designu dialogu hodnocení (RatingPromptComponent) se zbytkem aplikace (nativní Paper Dialog a ButtonComponent)
- přepracování obrazovky podpory (SupportView) do signaturního stylu řádků Nyx s levým akcentním proužkem a vlněním

## 0.21.0
- podpora vývoje aplikace formou In-App nákupů na Google Play
- ikona podpory v profilu vedle O aplikaci a responsivní sbalení řady ikon do kontextového menu pod 3 svislé tečky na menších displejích

## 0.20.0
- výzva k hodnocení na Google Play (vyskakovací karta zespodu displeje s možností ohodnotit nebo odložit na později)

## 0.19.4
- deletable replies v mailu

## 0.19.3
- aktualizace odkazu pro autorizaci aplikace na přihlašovací obrazovce (nastavení propojených aplikací na Nyx.cz)

## 0.19.2
- oprava nefunkčního Android gesta zpět po návratu aplikace z pozadí (přepsání invokeDefaultOnBackPressed v MainActivity a obnova callbacku při onResume, fallback v NestedBackHandler)

## 0.19.1
- oprava vykreslování avatarů uživatelů ve výsledcích LLM (zamezení konfliktu s označením textu na Androidu, explicitní předávání nastavení a robustnější extrakce uživatelských jmen)

## 0.19.0
- oprava výpočtu výšky příspěvků ve flatlistu se zohledněním systémového měřítka písma (fontScale)
- oprava ořezávání posledního příspěvku v diskuzi: FlatList má flex: 1 namísto přetékající 100% výšky s horním odsazením a bezpečný spodní padding pro linku gest/FAB
- kontejner příspěvku používá minHeight pro zamezení oříznutí textu při drobných odchylkách měření

## 0.18.0
- v obecném nastavení jde zapnout rozbalovací navigační lišta; tažení lišty prstem do středu displeje ji nechá sledovat prst (lze zastavit, vrátit i dokončit), lišta se fadeuje do karty, která vyjíždí z kraje displeje; taby se přepínají jen z karty a ta se dá tažením zpět k okraji zavřít

## 0.17.6
- v poště pod swipem doleva u odeslaných zpráv remind a delete, u přijatých reply, remind a nahlasit

## 0.17.5
- swipeable header na zprávách v poště

## 0.17.4
- text příspěvků, mailů a výsledků asistenta jde označit a zkopírovat
- v obecném nastavení je přepínač označování textu, zapnutý

## 0.17.3
- ikona aplikace je adaptivní znak N, bez šedého rámečku, a na kruhové masce se kroužky neořezávají

## 0.17.2
- asistent ukládá a nabízí vlastní šablony promptu
- výchozí šablony jdou ve stejném dialogu přepsat a smazat

## 0.17.1
- model vybraný v asistentovi se použije v dalším dotazu, jako výchozí se uloží jen se zapnutým přepínačem
- systémový prompt se uloží jako výchozí až po potvrzení se zaškrtnutým uložením

## 0.17.0
- LLM asistent přes OpenRouter se zapíná v profilu, klíč zůstává jen v zařízení
- asistent a knihovna mají výběr modelu, vlastní instrukce, historii a frontu dotazů na pozadí
- v podmínkách a v About je odkaz na zásady ochrany soukromí

## 0.16.4
- hlavička časové osy je Timeline událostí a počet dní ukazuje jako 1 den, 2 dny nebo 5 dní
- linky mezi dny jsou 1 px a končí se stejnou mezerou před nulou
- výběr počtu dní v hlavičce už po klepnutí nezůstane na staré hodnotě

## 0.16.3
- časová osa má vpravo stupnici po 6 hodinách s časy 0, 6, 12 a 18, pod kartami událostí
- od šesti dní na displej zůstávají jen časy 0 a 12, do tří dnů přibývají i hodinové značky

## 0.16.2
- na časové ose je v aktuálním čase čára přes šířku a počet dní je i v hlavičce
- ikony na kartě jsou dole jen když se vejdou pod text a vedle sebe se vejde víc než tři

## 0.16.1
- časová osa má v obecném nastavení počet dní na výšku displeje, výchozí je 5
- karta události na ose už neukazuje text účasti

## 0.16.0
- časová osa událostí z rozbaleného FAB: minulost nahoře, sedm dní na displej, blok od času začátku do konce

## 0.15.7
- galerie má počet fotek vlevo nad velikostí a tapnutí schová i ikony

## 0.15.6
- diskuze se seznamem inzerátů nebo událostí nemá ve FAB nový příspěvek, šipka zpět ho sbalí

## 0.15.5
- příspěvek typu událost v diskuzi se vykreslí jako řádek seznamu událostí

## 0.15.4
- filtr událostí drží hledání 20 px pod kalendářem a výška karty sleduje počet týdnů
- na malé obrazovce karta zůstane přes celou plochu a Smazat s Hledat jsou dole

## 0.15.3
- kalendář událostí má menší podbarvení dnů a mezeru mezi rámečkem a výplní

## 0.15.2
- dialog účastníků má u mě stejný levý okraj jako u přátel
- seznam událostí nemá u ikon odznak účasti

## 0.15.1
- účast na události se po uložení načte znovu, jméno je seřazené a ve verzálkách
- na seznamu i detailu je moje ikona první před přáteli, v obecném nastavení jde vypnout

## 0.15.0
- záložky: u rozbalené sekce oko přepíná vše, jen nepřečtené a jen přečtené, v obecném nastavení jde vypnout

## 0.14.12
- detail události má u ikon přátel odznak jdu nebo zajímá, v obecném nastavení jde vypnout

## 0.14.10
- účast na události jde přes `nyx-api` 0.5.2

## 0.14.9
- detail události má pod účastníky tlačítka jdu, zajímá mě a nejdu

## 0.14.8
- dialog účastníků má stejnou hlavičku a řádky jako detail hodnocení, pod řádky je barva D

## 0.14.7
- seznam událostí má + pro založení na webu, prohlížeč si pamatuje přihlášení

## 0.14.6
- detail události: datum a místo jsou vpravo na řádku s pořadatelem, popis začíná zvýrazněným názvem
- řádek v seznamu má nahoře tmavý okraj a místo konání je na vlastním řádku

## 0.14.5
- seznam a detail události ukazují ikony přátel, zbytek účastníků je „a N dalších“
- filtr událostí už nepřekrývá seznam, řádek otevře diskuzi

## 0.14.4
- detail události: počet účastníků je hned pod pořadatelem, oba řádky mají primary border
- po galerii se placeholder v diskuzi hned nahradí obrázkem

## 0.14.3
- detail události: pořadatel, čas, místo, popis, obrázky a pruh účastníků nad diskuzí
- řádek v seznamu událostí otevře diskuzi

## 0.14.2
- kalendář událostí jede za prstem a dá se v půlce vrátit
- hlavička filtru má stejný ripple a spring animaci jako hledání v diskuzi

## 0.14.1
- filtr událostí se otevírá hned, bez skládání všech měsíců
- posun měsíce nenačítá seznam znovu
- při otevřeném filtru patří vodorovný swipe kalendáři
- tlačítka filtru jsou hned pod výběry

## 0.14.0
- seznam událostí: tab s kalendářem, filtr a řazení, `nyx-api` 0.5.1

## 0.13.2
- fix: skok na nejstarší nepřečtený i když last_seen post už neexistuje

## 0.13.1
- fix: po otevření galerie se placeholder v diskuzi hned nahradí obrázkem

## 0.13.0
- nastavení stahování obrázků (vypnout / strop kB / neomezovat)
- cached obrázky se zobrazí rovnou i při vypnutém stahování / stropu kB
- Last / Reminders / Notifikace / Pošta používají stejné limity a prefetch obrázků jako diskuze
- galerie a placeholdery ukazují velikost (kB, nad 1 MB červeně tučně v MB)
- nastavitelná kvalita přikládaných jpeg při zmenšení (50–90 %, výchozí 75 %)
- šablony tučné a kurzíva v novém příspěvku
- nahrané video se vloží jako `<video>` tag

## 0.12.0
- `nyx-api` 0.3.2 (`last_seen_post_id` v bookmarks/historii)
- diskuze ze seznamu se otevře u prvního nepřečteného (1 stránka novějších + last_seen a starší), další novější pull-to-refresh

## 0.11.0
- hodnocení postu z galerie (thumbs up/down)
- po zavření galerie skok na poslední zobrazený post (bez animace)
- fix: fotky v galerii na celou obrazovku

## 0.10.10
- tlačítka po swipe hlavičky zase berou tap

## 0.10.9
- systémový Back zase prochází stacky a historii tabů

## 0.10.8
- sdílení obrázku z galerie na Androidu

## 0.10.7
- zpět swipe hlavičky postu (gesture-handler)

## 0.10.6
- ripple znovu oříznutý v bounds tlačítka

## 0.10.5
- galerie drží správný index po načtení dalších postů / dosažení konce diskuze

## 0.10.4
- compose dialog drží nad klávesnicí

## 0.10.3
- zpět ripple u tlačítek (TouchableRipple)

## 0.10.2
- menší splash logo (kruhová maska Android 12)
- loader při načítání obrázků v diskusi

## 0.10.0
- React Native 0.81, targetSdk 36, navigace v7
- hlavičky, FAB a insety pro Android 15+
- oprava nyx videí a YouTube náhledů
- přispěvatelé v About

## 0.9.0
- swipeovatelná hlavička postu
- oprava výpočtu výšky layoutu
