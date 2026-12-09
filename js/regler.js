/*
 * ============================================================================
 *  REGELUNDERLAG FÖR ROTAVDRAGSAPPEN
 * ============================================================================
 *  Allt som kan behöva ändras när reglerna ändras eller ett nytt år börjar
 *  finns i den här filen. Appens kod (app.js och berakning.js) läser härifrån
 *  och behöver normalt inte röras.
 *
 *  Så här är filen ordnad:
 *    1. version     – appens version och datum för senaste regelkontroll
 *    2. ar          – procentsats och tak per beskattningsår
 *    3. kallor      – länkar till Skatteverket och lagtext
 *    4. regler      – villkor, med lagrum och källa
 *    5. arbeten     – vanliga arbeten och om de ger rotavdrag
 *    6. rakneexempel och begrepp
 *
 *  Steg-för-steg inför ett nytt beskattningsår: se UNDERHALL.md.
 * ============================================================================
 */
var ROT = {

  /* --------------------------------------------------------------------------
   * 1. VERSION OCH KONTROLLSTÄMPEL
   *    Höj appVersion vid varje ändring (se CHANGELOG.md).
   *    Ändra kontrollerad till dagens datum varje gång underlaget har
   *    stämts av mot Skatteverket och lagtext.
   * ------------------------------------------------------------------------ */
  version: {
    app: '1.0.0',
    regelunderlag: '2026.1',
    kontrollerad: '2026-12-09',
    kontrolleradMot: ['skv-sa-fungerar', 'skv-ger-arbetet', 'skv-deklaration', 'lag2009'],
    // Det som ännu inte är kontrollerat. Töm när det är gjort.
    oppet: 'Paragrafhänvisningarna inom 67 kap. inkomstskattelagen är inte avstämda ordagrant mot lagtexten (lagtexten gick inte att hämta vid kontrollen). Kapitlet stämmer; de enskilda paragraferna bör kontrolleras.'
  },

  /* --------------------------------------------------------------------------
   * 2. BELOPP PER BESKATTNINGSÅR
   *    procent       – andel av arbetskostnaden (inkl. moms) som blir avdrag
   *    takRot        – högsta rotavdrag per person och år
   *    takRotOchRut  – högsta rot + rut tillsammans per person och år
   *    status        – 'fastställt' eller 'preliminärt'
   *    Lägg till nästa år genom att kopiera det senaste året.
   * ------------------------------------------------------------------------ */
  ar: {
    2026: {
      procent: 0.30,
      takRot: 50000,
      takRotOchRut: 75000,
      status: 'fastställt',
      kommentar: 'Ordinarie nivå. Den tillfälliga höjningen till 50 procent under 2025 gäller inte längre.'
    },
    2027: {
      procent: 0.30,
      takRot: 50000,
      takRotOchRut: 75000,
      status: 'preliminärt',
      kommentar: 'Inga beslutade ändringar för 2027 var kända när underlaget kontrollerades 2026-12-09. Kontrollera hos Skatteverket innan ni betalar 2027.'
    }
  },

  /* --------------------------------------------------------------------------
   * 3. KÄLLOR
   * ------------------------------------------------------------------------ */
  kallor: {
    'skv-sa-fungerar': {
      namn: 'Skatteverket: Så fungerar rotavdraget',
      url: 'https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrotavdraget.4.5947400c11f47f7f9dd80004014.html'
    },
    'skv-ger-arbetet': {
      namn: 'Skatteverket: Ger arbetet rätt till rotavdrag?',
      url: 'https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/gerarbetetratttillrotavdrag'
    },
    'skv-deklaration': {
      namn: 'Skatteverket: Rot- och rutavdrag i deklarationen',
      url: 'https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/rotochrutavdragideklarationen.4.15532c7b1442f256baeae3e.html'
    },
    'skv-gron-teknik': {
      namn: 'Skatteverket: Så fungerar skattereduktion för grön teknik',
      url: 'https://www.skatteverket.se/privat/fastigheterochbostad/gronteknik.4.676f4884175c97df4192870.html'
    },
    'il': {
      namn: 'Inkomstskattelagen (1999:1229), 67 kap.',
      url: 'https://rkrattsbaser.gov.se/sfst?bet=1999:1229'
    },
    'lag2009': {
      namn: 'Lag (2009:194) om förfarandet vid skattereduktion för hushållsarbete',
      url: 'https://rkrattsbaser.gov.se/sfst?bet=2009:194'
    }
  },

  /* --------------------------------------------------------------------------
   * 4. REGLER OCH VILLKOR
   *    id      – används av appen, ändra inte
   *    rubrik  – kort rubrik
   *    text    – förklaring på vardagssvenska
   *    lagrum  – var regeln står
   *    kalla   – nyckel i kallor ovan
   *    sok     – extra sökord för regelguiden
   * ------------------------------------------------------------------------ */
  regler: [
    {
      id: 'procent',
      rubrik: 'Avdraget är 30 procent av arbetskostnaden',
      text: 'Rotavdraget är högst 30 procent av arbetskostnaden inklusive moms. Hantverkaren drar av det direkt på fakturan, så ni betalar resten.',
      lagrum: '67 kap. inkomstskattelagen (skattereduktion för husarbete); 7 § lagen (2009:194) om förfarandet vid skattereduktion för hushållsarbete',
      kalla: 'skv-sa-fungerar',
      sok: 'procent procentsats 30 hur mycket steg 1'
    },
    {
      id: 'tak',
      rubrik: 'Högst 50 000 kronor per person och år',
      text: 'Varje person kan få högst 50 000 kronor i rotavdrag per år. Rotavdrag och rutavdrag får tillsammans vara högst 75 000 kronor per person och år. Därför kan det löna sig att vara flera ägare som delar på fakturan.',
      lagrum: '67 kap. inkomstskattelagen; 17 § lagen (2009:194) om förfarandet vid skattereduktion för hushållsarbete',
      kalla: 'skv-sa-fungerar',
      sok: 'tak maxbelopp max 50000 75000 gräns pott utrymme steg 2 rut'
    },
    {
      id: 'underlag',
      rubrik: 'Bara arbetskostnaden ger avdrag',
      text: 'Det är bara arbetet som ger avdrag. Material, maskiner, utrustning, avfallshantering, administration, resor, restid och logi ger inget avdrag. Be hantverkaren skriva arbetskostnaden för sig på offerten och fakturan. Vid fast pris för vissa jobb, till exempel borrning för bergvärme (35 procent) eller luftvärmepump (30 procent), räknas en fast del av priset som arbetskostnad.',
      lagrum: '67 kap. inkomstskattelagen (underlag för skattereduktion)',
      kalla: 'skv-sa-fungerar',
      sok: 'arbetskostnad material resor maskiner schablon fast pris offert faktura underlag'
    },
    {
      id: 'rotarbete',
      rubrik: 'Vad räknas som rotarbete?',
      text: 'Rotarbete är reparation, underhåll, ombyggnad och tillbyggnad av en bostad. Att bygga en helt ny bostad, en friggebod eller ett fristående garage är inte rotarbete. Sök på arbetet i regelguiden för att se vad som gäller.',
      lagrum: '67 kap. 13 a–13 b §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'rotarbete reparation underhåll ombyggnad tillbyggnad vad räknas'
    },
    {
      id: 'agande',
      rubrik: 'Du måste äga bostaden när arbetet görs',
      text: 'Du måste äga bostaden när arbetet utförs, och du eller dina föräldrar ska använda den som bostad eller fritidsbostad. Hyrd eller uthyrd bostad ger inget rotavdrag. Är du "dold ägare" – äger men inte står som ägare – måste ägandet först göras synligt genom avtal och inskrivning.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'äga ägare ägande hyresrätt hyra uthyrd dold ägare lagfart'
    },
    {
      id: 'nykopt',
      rubrik: 'Nyköpt bostad',
      text: 'Har ni köpt bostaden men inte flyttat in kan ni ändå få rotavdrag om ingen annan bor där, ni flyttar in direkt efter renoveringen och ni söker lagfart inom tre månader.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'nyköpt köpt flytta in lagfart tillträde'
    },
    {
      id: 'alder-skatt',
      rubrik: 'Ålder och skatt i Sverige',
      text: 'Du ska ha fyllt 18 år senast vid årets slut. Du ska bo i Sverige och betala skatt här, eller bo utomlands men ha minst 90 procent av dina förvärvsinkomster från Sverige.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'ålder 18 år bosatt skattskyldig utlandet'
    },
    {
      id: 'skattebegransning',
      rubrik: 'Avdraget kan inte bli större än din skatt',
      text: 'Rotavdraget dras från den skatt du betalar under året. Betalar du lite skatt, till exempel om du studerar, är föräldraledig eller har låg pension, kan du få mindre än det som står på fakturan. Då får du betala tillbaka mellanskillnaden. Begravningsavgift och allmän pensionsavgift kan inte användas till avdraget.',
      lagrum: '67 kap. inkomstskattelagen',
      kalla: 'skv-deklaration',
      sok: 'skatt låg inkomst pensionär student betala tillbaka slutlig skatt'
    },
    {
      id: 'narstaende',
      rubrik: 'Släkt och eget arbete ger inget avdrag',
      text: 'Du kan inte få rotavdrag om den som gör jobbet är släkt med dig, till exempel make, maka, sambo, föräldrar, barn eller syskon. Det gäller även om släktingen har eget företag. Ditt eget arbete ger inte heller avdrag.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'släkt närstående familj eget arbete själv sambo'
    },
    {
      id: 'betalning',
      rubrik: 'Betala elektroniskt',
      text: 'Ni måste betala med kort, Swish, bankgiro, överföring eller liknande. Kontanter, check och presentkort ger inget rotavdrag.',
      lagrum: '67 kap. inkomstskattelagen; lagen (2009:194)',
      kalla: 'skv-sa-fungerar',
      sok: 'betala betalning kontant swish kort elektronisk'
    },
    {
      id: 'betalningsar',
      rubrik: 'Året ni betalar avgör',
      text: 'Det är dagen ni betalar som styr vilket år avdraget räknas på, inte fakturadatumet. Arbetet ska vara utfört. Betalar ni i förskott över årsskiftet ska arbetet vara klart senast 31 januari året efter betalningen.',
      lagrum: '8 § lagen (2009:194) om förfarandet vid skattereduktion för hushållsarbete',
      kalla: 'skv-sa-fungerar',
      sok: 'år årsskifte beskattningsår betalningsdag förskott december januari'
    },
    {
      id: 'faktura',
      rubrik: 'Hantverkaren gör avdraget på fakturan',
      text: 'Företaget drar av rotavdraget på fakturan och begär sedan pengarna från Skatteverket. Begäran ska ha kommit in senast 31 januari året efter att ni betalade. Företaget ska ha F-skatt.',
      lagrum: '8 § lagen (2009:194) om förfarandet vid skattereduktion för hushållsarbete',
      kalla: 'skv-sa-fungerar',
      sok: 'faktura fakturamodellen f-skatt företag hantverkare ansökan 31 januari'
    },
    {
      id: 'flera-agare',
      rubrik: 'Flera ägare kan dela på avdraget',
      text: 'Är ni flera som äger och bor i bostaden kan ni dela på rotavdraget, och var och en har sitt eget tak. Tillsammans kan det aldrig bli mer än 30 procent av den totala arbetskostnaden. Det ska framgå av fakturan hur mycket var och en ska få. Bara den som äger bostaden och själv betalar kan få avdrag.',
      lagrum: '67 kap. inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'delägare flera ägare dela fördela sambo make maka'
    },
    {
      id: 'bostader',
      rubrik: 'Vilka bostäder ger rotavdrag?',
      text: 'Småhus (villa, radhus, fritidshus), ägarlägenhet och bostadsrätt. Bostaden får ligga i Sverige, i ett annat EU/EES-land eller i Schweiz. Hyrd bostad ger inget rotavdrag.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'bostad villa radhus fritidshus småhus ägarlägenhet utlandet eu'
    },
    {
      id: 'bostadsratt',
      rubrik: 'Bostadsrätt: bara inne i lägenheten',
      text: 'I en bostadsrätt ger bara arbete inne i lägenheten avdrag – innanför väggar, tak och golv – och bara det du själv ansvarar för enligt föreningens stadgar. Fasad, balkong, tak och ytterdörr ger inget avdrag.',
      lagrum: '67 kap. 13 a–13 b §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'bostadsrätt brf förening stadgar lägenhet'
    },
    {
      id: 'agarlagenhet',
      rubrik: 'Ägarlägenhet: den del du äger',
      text: 'I en ägarlägenhet ger arbete avdrag på den del du äger och har underhållsansvar för, till exempel lägenheten och din egen balkong eller terrass. Gemensamma utrymmen som entré, förråd och tvättstuga räknas inte.',
      lagrum: '67 kap. 13 a–13 b §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'ägarlägenhet'
    },
    {
      id: 'femar',
      rubrik: 'Femårsregeln för om- och tillbyggnad',
      text: 'Ni kan inte få rotavdrag för att bygga om eller bygga till de första fem åren efter det år huset byggdes färdigt. Året kallas värdeår och står i fastighetstaxeringen. Reparation och underhåll ger avdrag oavsett hur gammalt huset är.',
      lagrum: '67 kap. 13 a–13 b §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'fem år femårsregeln nytt hus värdeår nybyggt'
    },
    {
      id: 'nybygge',
      rubrik: 'Nybyggnation ger aldrig rotavdrag',
      text: 'Att bygga en ny bostad, eller en fristående friggebod, ett garage eller växthus, ger inget rotavdrag. Inte heller att riva ett hus och bygga upp ett nytt.',
      lagrum: '67 kap. 13 a–13 b §§ inkomstskattelagen',
      kalla: 'skv-ger-arbetet',
      sok: 'nybyggnation nytt hus nybygge friggebod växthus'
    },
    {
      id: 'bidrag',
      rubrik: 'Bidrag och försäkring',
      text: 'Har ni fått bidrag från stat, kommun eller region för arbetet ger det inget rotavdrag. Betalar försäkringen för arbetet ger den delen inget avdrag.',
      lagrum: '67 kap. 11–19 §§ inkomstskattelagen',
      kalla: 'skv-sa-fungerar',
      sok: 'bidrag försäkring försäkringsersättning stöd'
    },
    {
      id: 'gron-teknik',
      rubrik: 'Rot eller grön teknik – inte båda',
      text: 'Solceller, batterier för solel och laddbox för elbil kan i stället ge skattereduktion för grön teknik. Samma arbete kan inte ge både rotavdrag och grön teknik.',
      lagrum: '67 kap. inkomstskattelagen',
      kalla: 'skv-gron-teknik',
      sok: 'grön teknik solceller laddbox batteri elbil'
    }
  ],

  /* --------------------------------------------------------------------------
   * 5. VANLIGA ARBETEN
   *    status   – i villa, radhus, fritidshus och ägarlägenhet:
   *               'ja' = ger rotavdrag, 'nej' = ger inte, 'grans' = gränsfall
   *    br       – samma sak i bostadsrätt
   *    om       – true om det är ombyggnad/tillbyggnad (femårsregeln gäller)
   *    text     – förklaring; brText – extra förklaring för bostadsrätt
   *    exempel  – arbetskostnad i kronor som används i räkneexemplet
   * ------------------------------------------------------------------------ */
  arbeten: [
    { id: 'tak', namn: 'Byta eller lägga om tak', sok: 'takbyte tak takpannor plåttak takläggning yttertak omläggning', status: 'ja', br: 'nej', exempel: 150000,
      text: 'Att byta takpannor eller plåttak ger rotavdrag för arbetet. Pannor, plåt, läkt och annat material ger inget avdrag.',
      brText: 'I en bostadsrätt är taket föreningens ansvar, så det ger inget rotavdrag för dig.' },
    { id: 'fonster', namn: 'Byta eller renovera fönster', sok: 'fönster fönsterbyte isolerglas fönsterrenovering', status: 'ja', br: 'grans', exempel: 40000,
      text: 'Att reparera eller byta fönster och isolerglas ger rotavdrag för arbetet.',
      brText: 'Innerfönster ger avdrag. Ytterfönster beror på om du eller föreningen ansvarar för dem enligt stadgarna.' },
    { id: 'ytterdorr', namn: 'Byta ytterdörr', sok: 'dörr ytterdörr entrédörr', status: 'ja', br: 'nej', exempel: 8000,
      text: 'Att byta ytterdörr i ett småhus ger rotavdrag för arbetet.',
      brText: 'Att byta ytterdörr i en bostadsrätt ger inte rotavdrag. Arbete på insidan av dörren gör det.' },
    { id: 'malning', namn: 'Måla och tapetsera inomhus', sok: 'måla målning tapetsera tapet spackla målare inomhus', status: 'ja', br: 'ja', exempel: 30000,
      text: 'Målning, tapetsering och spackling inomhus ger rotavdrag för arbetet.' },
    { id: 'fasad', namn: 'Måla, laga eller byta fasad', sok: 'fasad fasadmålning puts panel utvändig målning', status: 'ja', br: 'nej', exempel: 80000,
      text: 'Att måla, laga eller byta fasad på ett småhus ger rotavdrag för arbetet.' },
    { id: 'badrum', namn: 'Renovera badrum', sok: 'badrum badrumsrenovering kakel klinker våtrum dusch toalett handfat', status: 'ja', br: 'ja', exempel: 120000,
      text: 'Rivning, tätskikt, kakel, klinker och installation av dusch, toalett och handfat ger rotavdrag. Porslin, kakel och annat material ger inget avdrag.' },
    { id: 'kok', namn: 'Renovera eller byta kök', sok: 'kök köksrenovering köksluckor bänkskiva köksinredning', status: 'ja', br: 'ja', exempel: 50000,
      text: 'Montering av fast kök i samband med renovering och byte av köksluckor ger rotavdrag. Skåp, vitvaror och annat material ger inget avdrag.' },
    { id: 'golv', namn: 'Lägga eller slipa golv', sok: 'golv parkett slipa golvläggning laminat golvslipning', status: 'ja', br: 'ja', exempel: 35000,
      text: 'Att slipa, laga eller byta golv ger rotavdrag för arbetet.' },
    { id: 'el', namn: 'Dra ny el eller byta elcentral', sok: 'el elektriker elcentral proppskåp vägguttag eluttag elinstallation spotlights', status: 'ja', br: 'ja', exempel: 40000,
      text: 'Att dra in eller modernisera el, byta vägguttag och installera elcentral ger rotavdrag. Larm och övervakningskameror ger inget avdrag.',
      brText: 'I en bostadsrätt gäller det el inne i lägenheten.' },
    { id: 'vvs', namn: 'Byta vatten- och avloppsrör', sok: 'rör vvs rörmokare stambyte avloppsrör vattenledning rörbyte', status: 'ja', br: 'grans', exempel: 90000,
      text: 'Att dra in, reparera och byta vatten- och avloppsledningar ger rotavdrag för arbetet.',
      brText: 'Gäller bara det du själv ansvarar för. Ett stambyte som föreningen beställer ger inget rotavdrag för dig.' },
    { id: 'dranering', namn: 'Dränera husgrunden', sok: 'dränering dränera grund husgrund fukt källare', status: 'ja', br: 'nej', exempel: 100000,
      text: 'Att dränera husgrunden ger rotavdrag för arbetet, även markarbetet som hör till.' },
    { id: 'avlopp', namn: 'Anlägga avlopp eller ansluta till kommunalt VA', sok: 'avlopp enskilt avlopp trekammarbrunn infiltration va kommunalt vatten anslutning markarbete', status: 'ja', br: 'nej', exempel: 120000,
      text: 'Att anlägga enskilt avlopp, och markarbete för att dra in vatten, avlopp, el eller värme till huset, ger rotavdrag.' },
    { id: 'varmepump', namn: 'Installera värmepump eller bergvärme', sok: 'värmepump bergvärme luftvärmepump luft vatten borrning energibrunn jordvärme', status: 'ja', br: 'grans', exempel: 60000,
      text: 'Installation av värmepump ger rotavdrag för arbetet. Köper ni hela installationen till fast pris räknas en fast del av priset som arbetskostnad, till exempel 35 procent för borrning och 30 procent för luftvärmepump.',
      brText: 'I en bostadsrätt beror det på om du själv ansvarar för installationen enligt stadgarna.' },
    { id: 'panna', namn: 'Byta värmepanna eller installera braskamin', sok: 'panna värmepanna pelletspanna oljepanna braskamin kamin eldstad element', status: 'ja', br: 'grans', exempel: 25000,
      text: 'Att installera, reparera och byta värmepanna, element och braskamin ger rotavdrag för arbetet.',
      brText: 'I en bostadsrätt beror det på om du själv ansvarar för det enligt stadgarna.' },
    { id: 'skorsten', namn: 'Mura eller laga skorsten, öppen spis eller kakelugn', sok: 'skorsten murstock öppen spis kakelugn murning', status: 'ja', br: 'grans', exempel: 30000,
      text: 'Att mura och reparera skorsten, murstock, öppen spis och kakelugn ger rotavdrag. Kontroll av eldstäder och skorstenar ger inget avdrag.',
      brText: 'I en bostadsrätt är skorstenen oftast föreningens ansvar. Kontrollera stadgarna.' },
    { id: 'tillbyggnad', namn: 'Bygga till huset', sok: 'tillbyggnad bygga till utbyggnad nytt rum', status: 'ja', br: 'ja', om: true, exempel: 200000,
      text: 'En tillbyggnad av bostadshuset ger rotavdrag för arbetet, men inte de första fem åren efter det år huset byggdes färdigt.',
      brText: 'I en bostadsrätt gäller det tillbyggnad av bostadsytan, till exempel när vinden blir en del av lägenheten.' },
    { id: 'ombyggnad', namn: 'Bygga om, till exempel flytta väggar eller inreda vinden', sok: 'ombyggnad bygga om vind vindsinredning planlösning riva vägg', status: 'ja', br: 'ja', om: true, exempel: 100000,
      text: 'Ombyggnad ger rotavdrag för arbetet, men inte de första fem åren efter det år huset byggdes färdigt.' },
    { id: 'altan', namn: 'Bygga altan eller balkong ihop med huset', sok: 'altan trädäck balkong uteplats veranda', status: 'ja', br: 'nej', om: true, exempel: 60000,
      text: 'Ger rotavdrag om altanen eller balkongen byggs ihop med huset. En fristående altan eller ett pooldäck ger inget avdrag.',
      brText: 'I en bostadsrätt ger det inget rotavdrag att bygga altan eller balkong.' },
    { id: 'inglasning', namn: 'Glasa in balkong eller altan', sok: 'inglasning glasa in balkong altan', status: 'ja', br: 'nej', exempel: 40000,
      text: 'Att glasa in balkong eller altan på ett småhus ger rotavdrag för arbetet.',
      brText: 'Balkongen räknas som utvändig i en bostadsrätt, så det ger inget rotavdrag.' },
    { id: 'hangranna', namn: 'Laga eller byta hängrännor och stuprör', sok: 'hängränna hängrännor stuprör plåt takavvattning', status: 'ja', br: 'nej', exempel: 15000,
      text: 'Att reparera, rengöra eller byta hängrännor och stuprör ger rotavdrag för arbetet.' },
    { id: 'isolering', namn: 'Tilläggsisolera', sok: 'isolering tilläggsisolera vind lösull', status: 'ja', br: 'nej', exempel: 30000,
      text: 'Tilläggsisolering av ett småhus ger rotavdrag för arbetet.',
      brText: 'Tilläggsisolering i en bostadsrätt ger inte rotavdrag.' },
    { id: 'asbest', namn: 'Sanera asbest eller radon', sok: 'asbest radon sanering', status: 'ja', br: 'ja', exempel: 40000,
      text: 'Sanering av asbest eller radon i samband med byggarbete ger rotavdrag. Mätning av radon eller asbest ger inget avdrag.' },
    { id: 'markis', namn: 'Montera markis', sok: 'markis solskydd', status: 'ja', br: 'nej', exempel: 6000,
      text: 'Att montera markis på ett småhus ger rotavdrag. Att reparera markiser, persienner och rullgardiner gör det inte.' },
    { id: 'avloppsrensning', namn: 'Rensa avlopp', sok: 'rensa avlopp stopp spolning', status: 'ja', br: 'grans', exempel: 4000,
      text: 'Att rensa avlopp ger rotavdrag. Att filma avloppsrör eller tömma slamtank gör det inte.',
      brText: 'I en bostadsrätt beror det på om avloppet är ditt eller föreningens ansvar.' },
    { id: 'byggstadning', namn: 'Byggstädning efter renoveringen', sok: 'städning byggstädning grovstädning', status: 'ja', br: 'ja', exempel: 5000,
      text: 'Byggstädning efter ett rotarbete ger rotavdrag. Bortforsling av skräp räknas inte som rotarbete.' },

    { id: 'laddbox', namn: 'Installera laddbox för elbil', sok: 'laddbox laddstolpe laddning elbil laddpunkt', status: 'grans', br: 'nej', exempel: 8000,
      text: 'En laddbox på fasaden eller i garaget kan ge rotavdrag, men ni kan i stället få skattereduktion för grön teknik. Samma arbete kan inte ge båda. En fristående laddstolpe ger inget rotavdrag.',
      brText: 'I en bostadsrätt ger laddpunkt inget rotavdrag.' },
    { id: 'solceller', namn: 'Installera solceller', sok: 'solceller solpaneler solenergi batteri', status: 'grans', br: 'nej', exempel: 40000,
      text: 'Solceller ger i första hand skattereduktion för grön teknik. Samma arbete kan inte ge både rot och grön teknik – kontrollera vad som gäller innan ni beställer.',
      brText: 'I en bostadsrätt ger solceller inget rotavdrag.' },
    { id: 'garage', namn: 'Bygga garage, förråd eller carport', sok: 'garage förråd carport gäststuga attefallshus friggebod komplementbyggnad', status: 'grans', br: 'nej', om: true, exempel: 80000,
      text: 'Ger rotavdrag bara som tillbyggnad: minst 75 procent av en sida ska sitta ihop med husets yttervägg, eller så ska det finnas en dörr emellan. Ett fristående nytt garage, förråd eller friggebod ger inget avdrag.' },

    { id: 'mark', namn: 'Lägga plattor, sten eller asfalt', sok: 'plattor sten stenläggning marksten asfalt uppfart gång trädgårdsgång uteplats', status: 'nej', br: 'nej', exempel: 50000,
      text: 'Att lägga sten eller plattor direkt på marken, asfaltera eller anlägga uppfarter och trädgårdsgångar ger inte rotavdrag.' },
    { id: 'pool', namn: 'Bygga eller laga utomhuspool', sok: 'pool utomhuspool bad poolbygge pooldäck', status: 'nej', br: 'nej', exempel: 100000,
      text: 'Utomhuspooler ger inte rotavdrag, inte heller om poolen byggs in i en altan. Pooldäck ger inte heller avdrag.' },
    { id: 'staket', namn: 'Bygga staket eller mur', sok: 'staket mur plank grind', status: 'nej', br: 'nej', exempel: 30000,
      text: 'Staket, murar och båtbryggor ger inte rotavdrag.' },
    { id: 'nyttHus', namn: 'Bygga ett nytt hus', sok: 'nybyggnation nytt hus bygga hus nybygge villa', status: 'nej', br: 'nej', exempel: 1000000,
      text: 'Att bygga en ny bostad ger aldrig rotavdrag, inte heller att riva ett hus och bygga upp ett nytt.' },
    { id: 'besiktning', namn: 'Besiktning, mätning och energideklaration', sok: 'besiktning överlåtelsebesiktning energideklaration fuktmätning radonmätning kontroll ritning arkitekt bygglov ovk', status: 'nej', br: 'nej', exempel: 10000,
      text: 'Besiktning, kontroller, mätningar, energideklaration, bygglovsritningar och arkitekt ger inte rotavdrag.' },
    { id: 'larm', namn: 'Installera larm eller övervakningskameror', sok: 'larm kamera övervakning inbrottslarm', status: 'nej', br: 'nej', exempel: 10000,
      text: 'Larm och övervakningskameror ger inte rotavdrag.' },
    { id: 'vitvaror', namn: 'Reparera tvättmaskin, diskmaskin eller annan vitvara', sok: 'vitvaror tvättmaskin diskmaskin torktumlare reparation', status: 'nej', br: 'nej', exempel: 2000,
      text: 'Ger inte rotavdrag. Reparation av vitvaror i hemmet kan i stället ge rutavdrag.' },
    { id: 'tradgard', namn: 'Trädgårdsarbete', sok: 'trädgård gräsmatta gräsklippning beskärning häck träd', status: 'nej', br: 'nej', exempel: 10000,
      text: 'Trädgårdsarbete som gräsklippning och beskärning räknas som rutarbete, inte rotarbete. Att anlägga ny gräsmatta ger inte rotavdrag.' }
  ],

  /* --------------------------------------------------------------------------
   * 6a. RÄKNEEXEMPEL
   *    Beloppen räknas fram av appen med årets regler, så exemplen stämmer
   *    automatiskt när procentsats eller tak ändras.
   *    andelar i procent. kostnadAr1 = del av arbetskostnaden som betalas
   *    första året (resten betalas året efter).
   * ------------------------------------------------------------------------ */
  rakneexempel: [
    { id: 'ex-en', rubrik: 'En ägare renoverar badrummet', sok: 'badrum en ägare enkel',
      text: 'Anna äger sitt radhus ensam. Arbetskostnaden för badrummet är 100 000 kronor och materialet 60 000 kronor.',
      arbetskostnad: 100000, personer: [{ namn: 'Anna', anvantRot: 0 }], andelar: [100] },
    { id: 'ex-tva', rubrik: 'Två ägare byter tak', sok: 'takbyte två ägare delägare sambo',
      text: 'Anna och Bo äger villan tillsammans och delar lika på fakturan. Arbetskostnaden för takbytet är 200 000 kronor.',
      arbetskostnad: 200000, personer: [{ namn: 'Anna', anvantRot: 0 }, { namn: 'Bo', anvantRot: 0 }], andelar: [50, 50] },
    { id: 'ex-tak', rubrik: 'Stor renovering – taket slår i', sok: 'tak taket stor renovering en ägare förlorat',
      text: 'Cecilia äger villan ensam. Arbetskostnaden är 250 000 kronor.',
      arbetskostnad: 250000, personer: [{ namn: 'Cecilia', anvantRot: 0 }], andelar: [100] },
    { id: 'ex-anvant', rubrik: 'En delägare har redan använt avdrag i år', sok: 'redan använt fördelning delägare pott',
      text: 'David har redan fått 40 000 kronor i rotavdrag i år, Eva inget. Arbetskostnaden är 100 000 kronor och de delar lika.',
      arbetskostnad: 100000, personer: [{ namn: 'David', anvantRot: 40000 }, { namn: 'Eva', anvantRot: 0 }], andelar: [50, 50] },
    { id: 'ex-arsskifte', rubrik: 'Dela upp betalningen över årsskiftet', sok: 'årsskifte två år dela upp betalning delfaktura',
      text: 'Fredrik äger villan ensam och har arbeten för 300 000 kronor i arbetskostnad. Han betalar 166 667 kronor av arbetskostnaden det första året och resten året efter.',
      arbetskostnad: 300000, kostnadAr1: 166667, personer: [{ namn: 'Fredrik', anvantRot: 0 }], andelar: [100] }
  ],

  /* --------------------------------------------------------------------------
   * 6b. ORD OCH BEGREPP
   * ------------------------------------------------------------------------ */
  begrepp: [
    { ord: 'Arbetskostnad', text: 'Det ni betalar för själva arbetet, inklusive moms. Material, resor och maskiner räknas inte. Det är bara arbetskostnaden som ger rotavdrag.' },
    { ord: 'Beskattningsår', text: 'Det kalenderår avdraget räknas på. För rotavdrag är det året ni betalar fakturan.' },
    { ord: 'Delägare', text: 'Någon som äger bostaden tillsammans med andra. Varje delägare har sitt eget tak för rotavdrag.' },
    { ord: 'Rotutrymme (pott)', text: 'Hur mycket rotavdrag en person har kvar att använda under året, alltså taket minus det som redan använts.' },
    { ord: 'Skattereduktion', text: 'En minskning av skatten. Rotavdraget är en skattereduktion: det dras från skatten du betalar.' },
    { ord: 'F-skatt', text: 'Ett godkännande från Skatteverket som visar att företaget själv betalar sin skatt. Hantverkaren måste ha F-skatt.' },
    { ord: 'Fakturamodellen', text: 'Hantverkaren drar av rotavdraget direkt på fakturan och får resten av pengarna från Skatteverket.' },
    { ord: 'Värdeår', text: 'Året ett hus räknas som färdigbyggt. Det står i fastighetstaxeringen och avgör femårsregeln.' },
    { ord: 'Närstående', text: 'Nära släkt, till exempel make, maka, sambo, föräldrar, barn och syskon. Arbete som utförs av närstående ger inget rotavdrag.' },
    { ord: 'Dold ägare', text: 'Någon som äger en del av bostaden men inte står som ägare. En dold ägare får inte rotavdrag.' },
    { ord: 'Rutavdrag', text: 'Avdrag för hushållsnära tjänster som städning och trädgårdsarbete. Rot och rut delar på 75 000 kronor per person och år.' },
    { ord: 'Grön teknik', text: 'En annan skattereduktion, för till exempel solceller och laddbox. Kan inte kombineras med rotavdrag för samma arbete.' },
    { ord: 'Småhus', text: 'En byggnad med en eller två bostäder, till exempel villa, radhus och fritidshus.' }
  ]
};

if (typeof module !== 'undefined' && module.exports) { module.exports = ROT; }
