/* ==========================================================================
   LAHZA — gift page: reads the gift from the URL, locks it until its time,
   then reveals it. Everything lives in the link; nothing is stored on a server.
   ========================================================================== */
(function () {
  'use strict';

  var ART = {
    envelope: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20420%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FDFBF6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F2DEE0%22%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%22glow%22%20cx%3D%2250%25%22%20cy%3D%2232%25%22%20r%3D%2262%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%22.30%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCC79B%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22burg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.7%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23541C35%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233E1226%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFDF8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E7DC%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22sh%22%20x%3D%22-30%25%22%20y%3D%22-30%25%22%20width%3D%22160%25%22%20height%3D%22160%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%2212%22%20stdDeviation%3D%2214%22%20flood-color%3D%22%233E1226%22%20flood-opacity%3D%22.18%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23bg%29%22%2F%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23glow%29%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%22612%22%20height%3D%22392%22%20rx%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.42%22%2F%3E%3Cg%20transform%3D%22rotate%28-6%20320%20210%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22212%22%20y%3D%2296%22%20width%3D%22216%22%20height%3D%22150%22%20rx%3D%228%22%20fill%3D%22url%28%23paper%29%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.8%22%2F%3E%3Cpath%20d%3D%22M240%20150%20h150%20M240%20176%20h110%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate%283%20320%20258%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22155.0%22%20y%3D%22170.0%22%20width%3D%22330%22%20height%3D%22176%22%20rx%3D%226.6000000000000005%22%20fill%3D%22url%28%23paper%29%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.6%22%2F%3E%3Cpath%20d%3D%22M155.0%20170.0%20L320%20268.56%20L485.0%20170.0%20%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.6%22%20stroke-opacity%3D%22.8%22%2F%3E%3Cpath%20d%3D%22M155.0%20346.0%20L320%20268.56%20L485.0%20346.0%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.2%22%20stroke-opacity%3D%22.45%22%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%22210%22%20r%3D%2236%22%20fill%3D%22url%28%23burg%29%22%20filter%3D%22url%28%23sh%29%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%22210%22%20r%3D%2230%22%20fill%3D%22none%22%20stroke%3D%22%23DCC79B%22%20stroke-opacity%3D%22.55%22%2F%3E%3Cpath%20d%3D%22M320%20192.0%20L325.76%20205.68%20L339.8%20207.84%20L328.64%20215.76%20L332.24%20228.72%20L320%20220.8%20L307.76%20228.72%20L311.36%20215.76%20L300.2%20207.84%20L314.24%20205.68%20Z%22%20fill%3D%22%23DCC79B%22%20opacity%3D%22.95%22%2F%3E%3C%2Fsvg%3E',
    box: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20420%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FDFBF6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F6E6DA%22%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%22glow%22%20cx%3D%2250%25%22%20cy%3D%2232%25%22%20r%3D%2262%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%22.30%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCC79B%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22burg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.7%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23541C35%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233E1226%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFDF8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E7DC%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22sh%22%20x%3D%22-30%25%22%20y%3D%22-30%25%22%20width%3D%22160%25%22%20height%3D%22160%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%2212%22%20stdDeviation%3D%2214%22%20flood-color%3D%22%233E1226%22%20flood-opacity%3D%22.18%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23bg%29%22%2F%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23glow%29%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%22612%22%20height%3D%22392%22%20rx%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.42%22%2F%3E%3Cg%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22190.0%22%20y%3D%22181.38400000000001%22%20width%3D%22260%22%20height%3D%22146.016%22%20rx%3D%229.100000000000001%22%20fill%3D%22url%28%23paper%29%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.6%22%2F%3E%3Crect%20x%3D%22179.6%22%20y%3D%22157.048%22%20width%3D%22280.8%22%20height%3D%2232.448%22%20rx%3D%227.8%22%20fill%3D%22%23FBF4E9%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.6%22%2F%3E%3Crect%20x%3D%22308.3%22%20y%3D%22181.38400000000001%22%20width%3D%2223.4%22%20height%3D%22146.016%22%20fill%3D%22url%28%23gold%29%22%20opacity%3D%22.9%22%2F%3E%3Crect%20x%3D%22179.6%22%20y%3D%22157.048%22%20width%3D%22280.8%22%20height%3D%2232.448%22%20fill%3D%22url%28%23gold%29%22%20opacity%3D%22.18%22%2F%3E%3Cpath%20d%3D%22M320%20157.048%20c-26.0%20-36.504%20-62.4%20-28.392000000000003%20-46.8%20-4.056%20c15.6%2012.168000000000001%2036.400000000000006%208.112%2046.8%204.056%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%222.2%22%2F%3E%3Cpath%20d%3D%22M320%20157.048%20c26.0%20-36.504%2062.4%20-28.392000000000003%2046.8%20-4.056%20c-15.6%2012.168000000000001%20-36.400000000000006%208.112%20-46.8%204.056%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%222.2%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M180%20131%20L181.98%20138.02%20L189%20140%20L181.98%20141.98%20L180%20149%20L178.02%20141.98%20L171%20140%20L178.02%20138.02%20Z%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.85%22%2F%3E%3Cpath%20d%3D%22M466%20125%20L467.54%20130.46%20L473%20132%20L467.54%20133.54%20L466%20139%20L464.46%20133.54%20L459%20132%20L464.46%20130.46%20Z%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.75%22%2F%3E%3Cpath%20d%3D%22M470%20294%20L471.32%20298.68%20L476%20300%20L471.32%20301.32%20L470%20306%20L468.68%20301.32%20L464%20300%20L468.68%20298.68%20Z%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.5%22%2F%3E%3C%2Fsvg%3E',
    letter: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20420%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FDFBF6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E4DC%22%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%22glow%22%20cx%3D%2250%25%22%20cy%3D%2232%25%22%20r%3D%2262%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%22.30%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCC79B%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22burg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.7%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23541C35%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233E1226%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFDF8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E7DC%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22sh%22%20x%3D%22-30%25%22%20y%3D%22-30%25%22%20width%3D%22160%25%22%20height%3D%22160%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%2212%22%20stdDeviation%3D%2214%22%20flood-color%3D%22%233E1226%22%20flood-opacity%3D%22.18%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23bg%29%22%2F%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23glow%29%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%22612%22%20height%3D%22392%22%20rx%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.42%22%2F%3E%3Cg%20transform%3D%22rotate%28-4%20320%20210%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22196%22%20y%3D%2286%22%20width%3D%22248%22%20height%3D%22260%22%20rx%3D%2210%22%20fill%3D%22url%28%23paper%29%22%20stroke%3D%22%23C5A46D%22%2F%3E%3Cpath%20d%3D%22M232%20136%20h180%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M232%20162%20h180%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M232%20188%20h180%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M232%20214%20h180%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M232%20240%20h110%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.5%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M392%20322.0%20C362.0%20302.0%20367.2%20278.0%20380.8%20278.0%20C388.0%20278.0%20391.2%20283.2%20392%20286.4%20C392.8%20283.2%20396.0%20278.0%20403.2%20278.0%20C416.8%20278.0%20422.0%20302.0%20392%20322.0%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23541C35%22%20stroke-width%3D%222%22%20opacity%3D%221%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate%2824%20470%20300%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22452%22%20y%3D%22250%22%20width%3D%2216%22%20height%3D%22120%22%20rx%3D%228%22%20fill%3D%22url%28%23burg%29%22%2F%3E%3Cpath%20d%3D%22M452%20250%20l8%20-26%20l8%2026%20Z%22%20fill%3D%22%23DCC79B%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E',
    memories: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20420%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FDFBF6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F1DFE2%22%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%22glow%22%20cx%3D%2250%25%22%20cy%3D%2232%25%22%20r%3D%2262%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%22.30%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCC79B%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22burg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.7%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23541C35%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233E1226%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFDF8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E7DC%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22sh%22%20x%3D%22-30%25%22%20y%3D%22-30%25%22%20width%3D%22160%25%22%20height%3D%22160%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%2212%22%20stdDeviation%3D%2214%22%20flood-color%3D%22%233E1226%22%20flood-opacity%3D%22.18%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23bg%29%22%2F%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23glow%29%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%22612%22%20height%3D%22392%22%20rx%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.42%22%2F%3E%3Cg%20transform%3D%22rotate%28-8%20258%20220%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22163.0%22%20y%3D%22145.0%22%20width%3D%22190%22%20height%3D%22150%22%20rx%3D%228%22%20fill%3D%22%23FFFFFF%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.55%22%2F%3E%3Crect%20x%3D%22173.0%22%20y%3D%22155.0%22%20width%3D%22170%22%20height%3D%22120%22%20rx%3D%224%22%20fill%3D%22%23F5E6E8%22%2F%3E%3Cpath%20d%3D%22M258%20237.7%20C217.5%20210.7%20224.52%20178.3%20242.88%20178.3%20C252.6%20178.3%20256.92%20185.32%20258%20189.64%20C259.08%20185.32%20263.4%20178.3%20273.12%20178.3%20C291.48%20178.3%20298.5%20210.7%20258%20237.7%20Z%22%20fill%3D%22none%22%20stroke%3D%22%23541C35%22%20stroke-width%3D%222%22%20opacity%3D%221%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate%287%20390%20210%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22295.0%22%20y%3D%22135.0%22%20width%3D%22190%22%20height%3D%22150%22%20rx%3D%228%22%20fill%3D%22%23FFFFFF%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.55%22%2F%3E%3Crect%20x%3D%22305.0%22%20y%3D%22145.0%22%20width%3D%22170%22%20height%3D%22120%22%20rx%3D%224%22%20fill%3D%22%23F5E6E8%22%2F%3E%3Ccircle%20cx%3D%22390%22%20cy%3D%22190%22%20r%3D%2226%22%20fill%3D%22%23DCC79B%22%20opacity%3D%22.85%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate%28-1%20320%20268%29%22%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22220.0%22%20y%3D%22193.0%22%20width%3D%22200%22%20height%3D%22150%22%20rx%3D%228%22%20fill%3D%22%23FFFFFF%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.55%22%2F%3E%3Crect%20x%3D%22230.0%22%20y%3D%22203.0%22%20width%3D%22180%22%20height%3D%22120%22%20rx%3D%224%22%20fill%3D%22%23F5E6E8%22%2F%3E%3Cpath%20d%3D%22M270%20320%20c%2020%20-30%2040%20-30%2060%200%20c%2020%20-30%2040%20-30%2060%200%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%223%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M160%20122%20L161.76%20128.24%20L168%20130%20L161.76%20131.76%20L160%20138%20L158.24%20131.76%20L152%20130%20L158.24%20128.24%20Z%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.8%22%2F%3E%3Cpath%20d%3D%22M500%20314%20L501.32%20318.68%20L506%20320%20L501.32%20321.32%20L500%20326%20L498.68%20321.32%20L494%20320%20L498.68%20318.68%20Z%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.55%22%2F%3E%3C%2Fsvg%3E',
    birthday: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20420%22%20width%3D%22640%22%20height%3D%22420%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FDFBF6%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F7E7DA%22%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%22glow%22%20cx%3D%2250%25%22%20cy%3D%2232%25%22%20r%3D%2262%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%22.30%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCC79B%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C5A46D%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22burg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.7%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23541C35%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233E1226%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22paper%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22.4%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFDF8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F3E7DC%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22sh%22%20x%3D%22-30%25%22%20y%3D%22-30%25%22%20width%3D%22160%25%22%20height%3D%22160%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%2212%22%20stdDeviation%3D%2214%22%20flood-color%3D%22%233E1226%22%20flood-opacity%3D%22.18%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23bg%29%22%2F%3E%3Crect%20width%3D%22640%22%20height%3D%22420%22%20fill%3D%22url%28%23glow%29%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%22612%22%20height%3D%22392%22%20rx%3D%2218%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.42%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%22210%22%20r%3D%22118%22%20fill%3D%22none%22%20stroke%3D%22%23C5A46D%22%20stroke-opacity%3D%22.45%22%20stroke-dasharray%3D%222%208%22%2F%3E%3Cg%20filter%3D%22url%28%23sh%29%22%3E%3Crect%20x%3D%22296%22%20y%3D%22176%22%20width%3D%2248%22%20height%3D%22130%22%20rx%3D%2210%22%20fill%3D%22url%28%23paper%29%22%20stroke%3D%22%23C5A46D%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M320%20176%20v-18%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M320%20158%20c%20-14%20-18%202%20-38%2014%20-44%20c%206%2018%202%2034%20-14%2044%20Z%22%20fill%3D%22%23DCC79B%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%221.2%22%2F%3E%3Cpath%20d%3D%22M320%20300%20v22%22%20stroke%3D%22%23C5A46D%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22140%22%20r%3D%227%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.8%22%2F%3E%3Ccircle%20cx%3D%22452%22%20cy%3D%22132%22%20r%3D%229%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.85%22%2F%3E%3Ccircle%20cx%3D%22480%22%20cy%3D%22268%22%20r%3D%226%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22282%22%20r%3D%226%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.55%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%2274%22%20r%3D%226%22%20fill%3D%22%23C5A46D%22%20opacity%3D%220.5%22%2F%3E%3C%2Fsvg%3E'
  };
  var EXP_TO_KEY = {
    'ظرف سري': 'envelope',
    'صندوق هدية': 'box',
    'رسالة': 'letter',
    'ألبوم ذكريات': 'memories',
    'Timeline': 'birthday',
    'QR Surprise': 'birthday'
  };

  var $ = function (id) { return document.getElementById(id); };
  var lang = document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ar';
  var T = {
    ar: {
      locked: 'الهدية لسه مقفولة', opens: 'هتفتح يوم', hint: 'ارجع في الميعاد، أو استنى هنا. العداد بيتحدّث لوحده.',
      day: 'يوم', hour: 'ساعة', min: 'دقيقة', sec: 'ثانية',
      from: '— من', together: 'مع بعض من', days: 'يوم', dayOne: 'يوم',
      share: 'شارك الهدية على واتساب', copy: 'انسخ لينك الهدية', make: 'اعمل هدية زيها',
      copied: 'لينك الهدية اتنسخ.', gift: 'هدية', date: 'المناسبة',
      footer: 'LAHZA · لحظة — هدايا رقمية ومفاجآت', broken: 'اللينك ده ناقص أو مش مظبوط. اطلب من اللي بعتهولك يبعته تاني، أو ابدأ هديتك من هنا.',
      openBtn: 'افتح موقع LAHZA'
    },
    en: {
      locked: 'This gift is still sealed', opens: 'It opens on', hint: 'Come back at that time, or wait here. The counter updates itself.',
      day: 'days', hour: 'hours', min: 'minutes', sec: 'seconds',
      from: '— from', together: 'Together since', days: 'days', dayOne: 'day',
      share: 'Share the gift on WhatsApp', copy: 'Copy the gift link', make: 'Make a gift like this',
      copied: 'Gift link copied.', gift: 'A gift', date: 'Occasion',
      footer: 'LAHZA — digital gifts and surprise experiences', broken: 'This link is incomplete or broken. Ask whoever sent it to send it again, or start your own gift here.',
      openBtn: 'Open the LAHZA site'
    }
  }[lang];

  /* ---------------- decode the gift from the URL ---------------- */
  function decode(str) {
    try {
      var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return null; }
  }
  function payload() {
    var h = location.hash || '';
    var m = h.match(/[#&]d=([^&]+)/);
    if (!m) return null;
    return decode(decodeURIComponent(m[1]));
  }

  function applyStrings() {
    var set = function (id, text) { var el = $(id); if (el && text) el.textContent = text; };
    set('giftLockedLabel', T.locked);
    set('giftOpensLabel', T.opens);
    set('giftHint', T.hint);
    set('giftShare', T.share);
    set('giftCopy', T.copy);
    set('giftMake', T.make);
    set('giftFooter', T.footer);
    set('giftBrokenText', T.broken);
    var units = { d: T.day, h: T.hour, m: T.min, s: T.sec };
    [].slice.call(document.querySelectorAll('[data-unit]')).forEach(function (el) {
      var u = units[el.getAttribute('data-unit')];
      if (u) el.textContent = u;
    });
    if (lang === 'en') {
      var brokenLink = $('giftBroken');
      if (brokenLink) {
        var a = brokenLink.querySelector('a');
        if (a) a.textContent = T.openBtn;
      }
    }
  }
  applyStrings();

  function initializeGift(data, media) {
  if (!data || !data.msg) {
    var broken = $('giftBroken');
    if (broken) broken.hidden = false;
    var card = $('giftCard');
    if (card) card.hidden = true;
    return;
  }
  if (Array.isArray(media) && media.length) {
    var host = $('giftMedia');
    if (!host) { host = document.createElement('div'); host.id = 'giftMedia'; host.className = 'gift-media'; var msg = $('giftMessage'); if (msg && msg.parentNode) msg.parentNode.insertBefore(host, msg.nextSibling); }
    media.forEach(function (item) { var img = document.createElement('img'); img.src = item.url; img.alt = lang === 'en' ? 'A memory photo' : 'صورة من الذكريات'; img.loading = 'lazy'; host.appendChild(img); });
  }

  /* ---------------- fill it in ---------------- */
  var key = data.design && ART[data.design] ? data.design : (EXP_TO_KEY[data.exp] || 'envelope');
  var art = $('giftArt');
  if (art) { art.src = ART[key]; }
  var cardEl = $('giftCard');
  if (cardEl && data.tone) cardEl.setAttribute('data-tone', data.tone);

  var openAt = data.at ? new Date(data.at) : null;
  var now = Date.now();
  var locked = openAt && !isNaN(openAt.getTime()) && openAt.getTime() > now;

  var to = (data.to || '').trim() || (lang === 'en' ? 'you' : 'اللي بتحبه');
  var from = (data.from || '').trim();

  function fmtDate(d) {
    try {
      return d.toLocaleString(lang === 'en' ? 'en-GB' : 'ar-EG', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) { return d.toISOString(); }
  }

  if (locked) {
    $('giftToLocked').textContent = to;
    $('giftOpenAt').textContent = fmtDate(openAt);
    $('giftLocked').hidden = false;
    startCountdown(openAt);
  } else {
    reveal();
  }

  function reveal() {
    var lockedEl = $('giftLocked');
    if (lockedEl) lockedEl.hidden = true;
    var openEl = $('giftOpen');
    if (openEl) openEl.hidden = false;
    $('giftTo').textContent = to;
    $('giftMessage').textContent = data.msg;
    $('giftFrom').textContent = from ? T.from + ' ' + from : '';
    if (data.occ) $('giftOccasion').textContent = data.occ;
    if (data.date) {
      var dd = new Date(data.date);
      if (!isNaN(dd.getTime())) {
        $('giftDate').textContent = T.date + ': ' + dd.toLocaleDateString(lang === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
        $('giftDate').hidden = false;
      }
    }
    if (data.since) {
      var sd = new Date(data.since);
      if (!isNaN(sd.getTime())) {
        var days = Math.max(0, Math.floor((Date.now() - sd.getTime()) / 86400000));
        var n = days.toLocaleString(lang === 'en' ? 'en-GB' : 'ar-EG');
        $('giftTogether').textContent = T.together + ' ' + n + ' ' + (days === 1 ? T.dayOne : T.days);
        $('giftTogether').hidden = false;
      }
    }
    var actions = $('giftActions');
    if (actions) actions.hidden = false;
  }

  function startCountdown(target) {
    var cells = {
      d: document.querySelector('[data-cd="d"]'), h: document.querySelector('[data-cd="h"]'),
      m: document.querySelector('[data-cd="m"]'), s: document.querySelector('[data-cd="s"]')
    };
    var units = { d: T.day, h: T.hour, m: T.min, s: T.sec };
    function tick() {
      var diff = target.getTime() - Date.now();
      if (diff <= 0) { reveal(); return; }
      var s = Math.floor(diff / 1000);
      var vals = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      Object.keys(cells).forEach(function (k) {
        if (!cells[k]) return;
        cells[k].textContent = String(vals[k]).padStart(2, '0');
      });
      setTimeout(tick, 1000);
    }
    tick();
  }

  /* ---------------- share / copy ---------------- */
  function giftUrl() { return location.href; }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  var share = $('giftShare');
  if (share) share.addEventListener('click', function () {
    var text = (lang === 'en' ? 'A gift for you: ' : 'هدية ليك: ') + giftUrl();
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  var copy = $('giftCopy');
  if (copy) copy.addEventListener('click', function () {
    var url = giftUrl();
    var done = function () {
      if (window.LAHZA_POP && copy) window.LAHZA_POP(copy, lang === 'en' ? 'Copied' : 'تم النسخ');
      else toast(T.copied);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { fallback(url, done); });
    } else fallback(url, done);
  });
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------------- language toggle ---------------- */
  var langBtn = $('giftLang');
  if (langBtn) {
    langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
    langBtn.addEventListener('click', function () {
      var next = lang === 'ar' ? 'en' : 'ar';
      try { localStorage.setItem('lahza.lang', next); } catch (e) {}
      location.reload();
    });
  }
  }

  var publicId = new URLSearchParams(location.search).get('id');
  if (publicId) {
    fetch('/api/gifts/' + encodeURIComponent(publicId), { headers: { 'Accept': 'application/json' } })
      .then(function (response) { if (!response.ok) throw new Error('Gift not found'); return response.json(); })
      .then(function (result) { initializeGift(result.gift, result.media || []); })
      .catch(function () { initializeGift(null, []); });
  } else {
    initializeGift(payload(), []);
  }
})();
