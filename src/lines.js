/* Alle Sätze, die die Figuren sprechen – eine Quelle für Anzeige (App) und Vertonung (tools/tts.py).
   FIG_LINES(fig) liefert {schlüssel: text}. Audiodateien liegen unter audio/figuren/<fig>/<schlüssel>.mp3.
   Wichtig: Sätze enthalten keine wechselnden Wörter aus den Lesetexten, damit jede Figur nur einmal vertont werden muss. */
(function(root){
  "use strict";
  const FIG = {
    dog:     {name:"Fino",   role:"dein Lesebegleiter",
              w:{walk:"ohne Halt über die Wörter laufe", pause:"Sitz mache", emph:"Männchen mache", up:"hochspringe", down:"mich hinlege", updown:"hochspringe und mich gleich hinlege"}},
    lion:    {name:"Fiete",  role:"dein Lesebegleiter",
              w:{walk:"gleichmäßig über die Wörter laufe", pause:"mich kurz hinsetze", emph:"mein Maul weit aufreiße", up:"einen Hügel hinauflaufe", down:"einen Hügel hinunterlaufe", updown:"erst hinauf- und dann hinunterlaufe"}},
    car:     {name:"Ferri",  role:"dein Lesebegleiter",
              w:{walk:"ohne Halt über die Wörter fahre", pause:"stehen bleibe", emph:"meine Scheinwerfer leuchten lasse", up:"eine Rampe hochfahre", down:"eine Rampe runterfahre", updown:"hoch- und gleich wieder runterfahre"}},
    dragon:  {name:"Frido",  role:"dein Lesebegleiter",
              w:{walk:"ohne Halt über die Wörter fliege", pause:"in der Luft schwebe", emph:"Feuer speie", up:"nach oben fliege", down:"nach unten gleite", updown:"erst nach oben und dann nach unten fliege"}},
    fairy:   {name:"Feli",   role:"deine Lesebegleiterin",
              w:{walk:"ohne Halt über die Wörter schwebe", pause:"in der Luft anhalte", emph:"mit meinem Zauberstab zaubere", up:"nach oben fliege", down:"nach unten gleite", updown:"erst nach oben und dann nach unten fliege"}},
    unicorn: {name:"Funkel", role:"dein Lesebegleiter",
              w:{walk:"ohne Halt über meinen Regenbogen galoppiere", pause:"stehen bleibe", emph:"mein Horn leuchten lasse", up:"den Regenbogen hinaufgaloppiere", down:"den Regenbogen hinuntergaloppiere", updown:"über einen Regenbogenbogen galoppiere"}}
  };
  const MEAN = {walk:"gehören die Wörter zusammen. Lies sie in einem Rutsch", pause:"machst du eine kleine Pause", emph:"sagst du dieses Wort etwas stärker",
                up:"geht deine Stimme nach oben", down:"geht deine Stimme nach unten", updown:"geht deine Stimme erst hoch und dann runter"};
  const KID = {phr:"Wörter zusammen lesen", pau:"Pausen machen", emph:"wichtige Wörter stark machen", into:"die Stimme hoch und runter bewegen", tempo:"ein passendes Tempo finden"};
  /* alle Kombinationen, die über Niveaustufen (Variante A) oder Einzelkompetenz (Variante B) vorkommen */
  const COMP_SETS = [["phr","pau"],["phr","pau","tempo"],["emph","into"],["emph","into","tempo"],["phr","pau","emph","into"],["phr","pau","emph","into","tempo"]];
  const list = a => a.length > 1 ? a.slice(0,-1).join(", ") + " und " + a[a.length-1] : a[0];

  function FIG_LINES(fig){
    const F = FIG[fig]; const L = {};
    L.hi = `Hallo, ich bin ${F.name}!`;
    L.hello_first = `Hallo! Ich bin ${F.name}, ${F.role}! Gemeinsam entdecken wir, wie du mit Pausen, Betonungen und deiner Stimme eine Geschichte lebendig machen kannst.`;
    L.hello_again = `Hallo! Schön, dass du wieder da bist!`;
    for(const set of COMP_SETS) L["today_" + set.join("-")] = `Heute üben wir: ${list(set.map(k=>KID[k]))}.`;
    L.outro = `Schau mal, wie ich mich bewege. Dann probieren wir es zusammen aus!`;
    L.check = `Jetzt zeigst du, was du kannst! Ich schaue nur zu und bin ganz leise.`;
    L.help = `Brauchst du Hilfe bei diesem Wort?`;
    L.praise_0 = `Schön, dass du so gut mitgelesen hast!`;
    L.praise_1 = `Prima, du bist drangeblieben!`;
    L.praise_2 = `Toll, wie du mitgelesen hast!`;
    L.praise_full = `Super, du hast den ganzen Teil ohne lange Stopps gelesen!`;
    L.praise_hard = `Super, du hast den ganzen Teil geschafft, auch die schweren Wörter!`;
    L.praise_great = `Wow, das hat richtig gut geklappt!`;
    L.praise_most = `Vieles hat schon gut geklappt!`;
    L.hint_keep = `Mach genau so weiter! Ich zeige dir weiter, worauf du achten kannst.`;
    L.listen_wait = `Ich höre mir kurz an, wie du gelesen hast.`;
    for(const m of ["walk","pause","emph","up","down","updown"]) L["hint_" + m] = `Achte darauf: Wenn ich ${F.w[m]}, dann ${MEAN[m]}.`;
    L.hint_tempo = `Achte auf mein Tempo: Bei schweren Stellen werde ich langsamer. Lies ungefähr so schnell wie ich, nicht hetzen!`;
    L.hint_none = `Achte beim nächsten Lesen auf meine Bewegungen.`;
    L.next_again = `Lies den Teil gleich noch einmal und dann den nächsten Teil.`;
    L.next_alone = `Gleich liest du noch einen Teil ganz allein. Ich schaue nur zu.`;
    L.why_pause = `Hier ist ein Gedanke zu Ende. Eine kleine Pause hilft deinen Zuhörern, das Gehörte zu verstehen. Ohne Pause rutschen die Gedanken ineinander. Mitten in Wortgruppen, die zusammengehören, machst du aber keine Pause.`;
    L.why_emph = `Dieses Wort ist in dem Satz besonders wichtig. Es sagt etwas Neues oder Besonderes. Wenn du es etwas stärker sagst, merken deine Zuhörer sofort, worauf es ankommt. Liest du alle Wörter gleich, klingt der Text schnell langweilig.`;
    L.why_up = `Auf diese Frage kann man mit Ja oder Nein antworten. Bei solchen Fragen geht die Stimme am Ende nach oben. So hören deine Zuhörer: Hier wird etwas gefragt.`;
    L.why_wq = `Das ist eine Frage mit einem W-Wort, zum Beispiel wer, wie oder warum. Bei solchen Fragen geht die Stimme am Ende meistens nach unten, fast wie bei einem erzählenden Satz. Das Fragewort selbst klingt dafür etwas höher.`;
    L.why_down = `Hier ist der Satz zu Ende. Am Ende eines erzählenden Satzes geht die Stimme nach unten. So hören deine Zuhörer: Dieser Gedanke ist fertig. Bleibt die Stimme oben, klingt es, als käme noch etwas.`;
    L.why_updown = `Hier geht die Stimme erst hoch und dann wieder runter. So klingt das Wort aufgeregt, überrascht oder ganz besonders wichtig. Das passt zu Ausrufen und spannenden Stellen. Probier es aus: Es klingt gleich viel lebendiger.`;
    L.why_walk = `Diese Wörter gehören zusammen und ergeben zusammen einen Sinn. Wenn du sie in einem Rutsch liest, verstehen deine Zuhörer sie besser. Machst du mittendrin eine Pause, klingt es abgehackt. Die gleiche Farbe im Text zeigt dir, was zusammengehört.`;
    L.why_tempo = `Schwierige Stellen darfst du langsamer lesen, leichte Stellen etwas flüssiger. Wenn du hetzt, kommen deine Zuhörer nicht mit. Wenn du sehr langsam liest, verlieren sie den Faden. Mein Tempo zeigt dir, was gut passt.`;
    L.quit = `Wir sind schon so weit gekommen! Schaffst du noch einen Teil?`;
    L.pause_break = `Okay, wir machen eine kurze Pause. Strecke dich mal und atme tief durch. Wenn du bereit bist, tippe auf Weiter.`;
    L.easier = `Kein Problem! Wir nehmen einen leichteren Text. Den anderen Text versuchen wir später wieder.`;
    L.no_easier = `Einen leichteren Text habe ich gerade nicht. Wollen wir diesen Teil noch einmal ganz langsam zusammen lesen?`;
    L.choose_text = `Möchtest du einen leichteren Text lesen, oder bleibst du bei diesem Text?`;
    L.stay_text = `Super, wir bleiben bei diesem Text. Du schaffst das!`;
    L.explain_1 = `Pass auf: Wenn ich ${F.w.walk}, gehören die Wörter zusammen. Lies sie in einem Rutsch. Wenn ich ${F.w.pause}, machst du eine kleine Pause.`;
    L.explain_2 = `Pass auf: Wenn ich ${F.w.emph}, sagst du das Wort etwas stärker. Wenn ich ${F.w.up}, geht deine Stimme nach oben. Wenn ich ${F.w.down}, geht sie nach unten.`;
    L.explain_tempo = `Und mein Tempo zeigt dir, wie schnell du lesen kannst. Schwere Stellen darfst du langsamer lesen.`;
    L.example_intro = `Hör mal, so klingt der Satz:`;
    L.intro_walk = `Schau mal: Wenn ich ${F.w.walk}, gehören die Wörter zusammen. Dann liest du sie in einem Rutsch, ohne anzuhalten.`;
    L.intro_pause = `Und jetzt pass auf: Wenn ich ${F.w.pause}, machst du eine kleine Pause. So merken deine Zuhörer, dass ein Gedanke zu Ende ist.`;
    L.intro_emph = `Schau mal: Wenn ich ${F.w.emph}, ist das Wort besonders wichtig. Dann sagst du es etwas stärker.`;
    L.intro_up = `Wenn ich ${F.w.up}, geht deine Stimme nach oben. Das passt oft zu Fragen, auf die man mit Ja oder Nein antwortet.`;
    L.intro_down = `Und wenn ich ${F.w.down}, geht deine Stimme nach unten. So klingt ein Satz, der zu Ende ist.`;
    L.intro_tempo = `Ich lese in einem festen Tempo vor. Versuch, ungefähr so schnell zu lesen wie ich.`;
    L.not_heard = `Hm, ich habe die Wörter aus dem Text nicht gehört. Lies den Teil bitte noch einmal laut vor.`;
    L.end_done = `Super gemacht! Du hast heute fleißig vorgelesen und am Ende einen Teil ganz allein geschafft. Ich freue mich schon auf das nächste Mal!`;
    L.end_early = `Danke fürs Lesen! Für heute hören wir auf. Deine Lehrkraft bekommt Bescheid, und beim nächsten Mal machen wir zusammen weiter.`;
    return L;
  }
  root.FIG_LINES = FIG_LINES;
  root.FIG_LINE_DATA = {FIG, COMP_SETS};
  if(typeof module !== "undefined") module.exports = {FIG_LINES, FIG, COMP_SETS};
})(typeof window !== "undefined" ? window : globalThis);
