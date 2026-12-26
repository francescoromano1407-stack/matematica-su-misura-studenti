# Matematica su misura

**Matematica su misura** è un sistema di apprendimento modulare e adattivo nato dall’iniziativa di due studenti di Economia presso il Dipartimento di Scienze Economico-Sociali e Matematico-Statistiche (ESOMAS) dell'Università di **Torino**. Sviluppato a partire dai contenuti di **Matematica per l’economia I (SEM0096)** dell’anno accademico **2025/2026**, il progetto formalizza un’architettura didattica replicabile per qualsiasi insegnamento universitario.

Nei **20 moduli** sono integrati esposizioni teoriche, **100 esercizi svolti** e **31 animazioni interattive**. Per ciascun argomento lo studente può scegliere il percorso cognitivo più adatto (deduttivo, induttivo o basato sugli appunti delle lezioni), verificare la propria preparazione e compilare un quaderno di studio personalizzato esportabile in PDF.

[Scarica per computer (ZIP)][zip] · [Scarica app Android (APK)][apk] · [Guida rapida (IT/EN)](docs/corso/LEGGIMI.txt)

https://github.com/user-attachments/assets/68068156-2519-440f-9fdf-c89e1daf21f9

## Architettura didattica e flusso di utilizzo

1. **Accesso offline-first:** una volta scaricato il pacchetto da questo repository (è richiesto un account GitHub autorizzato), la piattaforma opera interamente in locale senza necessità di connessione o autenticazione.
2. **Selezione del percorso cognitivo:** per ogni modulo è possibile impostare l’approccio espositivo preferito — deduttivo (**Versione A**), induttivo (**Versione B**) o aderente alle lezioni (**Versione Base**).
3. **Valutazione formativa e sintesi:** gli esercizi guidati e i test di sblocco orientano il ripasso autonomo, consentendo di generare un quaderno PDF su misura (con animazioni MP4 allegate o sorgente LaTeX).

## Download e avvio

| Dispositivo | File | Istruzioni operative |
| --- | --- | --- |
| **Computer** (Windows / macOS) | [Matematica_modulare.zip][zip] (184 MB) | Estrai l’intero archivio in una cartella locale e apri `Matematica_su_misura.html` con un browser aggiornato (su macOS: tasto destro → *Apri con → Safari*). |
| **Android** (8.0 o successivo) | [Matematica-su-misura-3.0.3.apk][apk] (120 MB) | Installa il pacchetto applicativo, che integra già tutti i materiali (non richiede lo ZIP). Verifica che *Android System WebView* sia aggiornato. |
| **iPadOS e iOS** | [Matematica_modulare.zip][zip] o export da PC | La compatibilità nativa completa sui dispositivi Apple è in fase di verifica. Per la consultazione su iPad o iPhone è possibile esportare il quaderno da computer in formato **PDF + MP4 (ZIP)** e trasferirlo sul dispositivo. |

> **Risoluzione pagina bianca su computer:** assicurati di aver estratto l’intero archivio mantenendo `Matematica_su_misura.html` nella medesima directory delle sue sottocartelle. Se scarichi dalla sezione *Releases*, seleziona `Matematica_modulare.zip` tra gli allegati della versione ed evita gli archivi *Source code*.

## Impostazione metodologica dei moduli (A, B e Base)

Ogni unità didattica affronta lo stesso nucleo concettuale secondo tre diverse architetture espositive. È possibile definire una preferenza globale in **Le tue preferenze** e modificarla granularmente modulo per modulo, combinando approcci differenti all’interno dello stesso quaderno:

| Versione | Approccio metodologico | Contesto d’uso consigliato |
| --- | --- | --- |
| **A · Dalla regola all’applicazione** | Impostazione deduttiva: parte dalla definizione formale o dal teorema per giungere agli esempi applicativi. | Per consolidare il procedimento e verificare ipotesi, condizioni di validità e passaggi formali. |
| **B · Dai casi alla regola** | Impostazione induttiva: muove dall’analisi di casi concreti per astrarre la formulazione generale. | Per costruire l’intuizione matematica prima di affrontare il formalismo della regola. |
| **Base · Appunti del corso** | Ricostruzione sistematica e trascrizione strutturata delle lezioni frontali. | Per confrontare un passaggio o una dimostrazione con lo svolgimento presentato in aula. |

*Esempio di combinazione:* è possibile adottare la **Versione B** per intuire il comportamento locale di un limite, passare alla **Versione A** per sistematizzare le regole di derivazione e consultare la **Versione Base** per rivedere una dimostrazione formale.

## Programma e articolazione dei moduli

| Moduli | Nucleo tematico |
| --- | --- |
| **01–05** | Rappresentazione grafica, logica e quantificatori, teoria degli insiemi, numeri reali, cardinalità, estremi superiori e inferiori. |
| **06–10** | Spazi vettoriali e ottimi di Pareto, metriche e intorni, algebra matriciale, determinanti, funzioni e invertibilità. |
| **11–15** | Limiti, continuità, calcolo differenziale in una variabile, ottimizzazione libera, differenziale e sviluppi di Taylor. |
| **16–17** | Calcolo differenziale in più variabili, gradiente, piano tangente, matrice Hessiana e punti di sella. |
| **18–20** | Teoria dell’integrazione e somme di Riemann, teorema della media integrale, primitive e teorema fondamentale del calcolo. |

**Accesso non lineare:** il modulo **01 (Grafici e strumenti di partenza)** è accessibile fin dal primo avvio. Per affrontare direttamente un argomento avanzato senza completare l’intera sequenza propedeutica, è sufficiente superare il test del modulo immediatamente precedente (ad esempio, il superamento del test del modulo **12** sblocca direttamente il modulo **13**).

## Pratica autonoma e valutazione formativa

* **Esercizi liberi (100 esercizi, 5 per modulo):** consentono di esercitarsi sui moduli sbloccati per singolo capitolo oppure tramite estrazione casuale senza ripetizioni. Ogni esercizio include suggerimenti graduali e lo svolgimento analitico completo. L’indicatore **Segna come svolto** ha funzione esclusivamente auto-valutativa e non abilita nuovi moduli.
* **Test di ripasso (progressione modulare):** prove da 5 quesiti a correzione automatica con revisione finale dei procedimenti. Il ventesimo modulo costituisce la verifica conclusiva del percorso.

| Risposte corrette | Esito della verifica |
| --- | --- |
| **4 o 5** | Sblocco immediato del modulo successivo. |
| **3** | Previa revisione degli errori, è possibile selezionare **Ho ripassato: conferma lo sblocco** (il punteggio registrato resta 3/5). |
| **Da 0 a 2** | Consultazione delle soluzioni e possibilità di ripetere la prova senza limitazioni. |

*Nota sulla progressione:* ripetere un test ottenendo un punteggio inferiore non revoca gli sblocchi già acquisiti; i risultati hanno finalità esclusivamente diagnostica e non incidono sulla valutazione d’esame ufficiale.

## Compilazione del quaderno, annotazioni e portabilità dei dati

* **Generazione del quaderno:** nella sezione **I tuoi argomenti** è possibile selezionare i capitoli desiderati (**Lo includo**, oppure **Non sono sicuro** per una breve autovalutazione orientativa) e generare il documento tramite **Componi il mio quaderno**. Da **Il tuo quaderno** è possibile esportare il materiale in formato **PDF**, **PDF + MP4 (ZIP)** (integrando le animazioni per la fruizione offline) oppure come **sorgente LaTeX**.
* **Strumenti di annotazione:** in **Leggi un PDF** è possibile annotare le pagine affiancando un foglio di lavoro; tramite **Formula** si accede a *GeowiType* per la composizione di espressioni matematiche.
* **Persistenza e trasferimento dei progressi:** i dati di avanzamento sono salvati in locale nel browser o nell’applicazione. Prima di cambiare dispositivo, browser o versione del software, si raccomanda di utilizzare **I miei progressi → Esporta progressi** e reimportare il file tramite **Importa progressi** (i PDF annotati e i quaderni GeowiType richiedono un salvataggio separato).

## Estendibilità ad altri insegnamenti

Confronta gli [argomenti del corso](#programma-e-articolazione-dei-moduli) con il programma del tuo esame — anche avvalendoti di strumenti di intelligenza artificiale — per selezionare esclusivamente i moduli pertinenti, tenendo conto che contenuti e prerequisiti possono variare tra diverse edizioni dello stesso insegnamento.

L’architettura del sistema è progettata per essere **generalizzata a qualsiasi disciplina universitaria**, affiancando a ogni materia repertori strutturati di esempi, trattazioni teoriche e verifiche formative. L’obiettivo è promuovere l’autonomia nello studio: lascia una stella al repository per supportare il progetto e adattalo al tuo percorso. Contattaci per confronti metodologici o collaborazioni.

> **Esempio di trasposizione disciplinare (Statistica):** un modulo introduttivo sugli indici di posizione può partire dall’analisi dei canoni di locazione di cinque appartamenti: *se raddoppia esclusivamente il canone più elevato, come variano media aritmetica e mediana?* Lo studente formula una previsione, verifica analiticamente il risultato e formalizza nel proprio quaderno la diversa sensibilità dei due indicatori ai valori anomali.

## Documentazione e accessibilità

* **Accessibilità e usabilità:** supporto completo alla navigazione da tastiera, regolazione della dimensione tipografica, tema scuro e tutorial introduttivo riapribile dalla barra superiore (dettagli nella sezione interna *Accessibilità e guida*).
* [Guida rapida in italiano e inglese](docs/corso/LEGGIMI.txt)
* [Basi pedagogiche del progetto (PDF)](docs/basi-pedagogiche.pdf)
* [Note della versione v3.0.3][versione]
* [Impronte SHA-256 dei pacchetti][impronte]
* [Licenze e crediti delle registrazioni](docs/corso/licenses/)

## Ideazione e contributi

### [Francesco Romano](https://github.com/francescoromano1407-stack) · [LinkedIn](https://www.linkedin.com/in/francesco-romano-9b625a42b/)

**Coideatore · Sviluppo tecnologico e progettazione dell’interfaccia**

Coordina lo sviluppo dell’architettura software e ne cura la revisione tecnica. Progetta l’interfaccia utente e implementa le funzionalità interattive della piattaforma.

`#CoIdeazione` `#WebDevelopment` `#WebDesign` `#UIUXDesign` `#EducationalTechnology`

### [Matteo Bonin](https://github.com/matteobonin-trying) · [LinkedIn](https://www.linkedin.com/in/matteo-bonin-306446337/)

**Coideatore · Coordinamento progettuale e sperimentazione didattica**

Referente istituzionale del progetto. Coordina il gruppo di lavoro e le sperimentazioni pilota, monitora gli esiti didattici e cura il trasferimento metodologico. Contribuisce alla definizione dell’impianto pedagogico del corso.

`#CoIdeazione` `#LearningSciences` `#ProjectManagement` `#InstructionalDesign` `#KnowledgeTransfer`

## Licenza

Il codice sorgente dell’interfaccia è distribuito sotto licenza **MIT**, mentre i contenuti didattici (testi, esercizi svolti e animazioni) sono distribuiti sotto licenza **Creative Commons Attribuzione - Non commerciale - Condividi allo stesso modo 4.0 Internazionale (CC BY-NC-SA 4.0)**. Consulta il file [LICENSE](LICENSE) per i dettagli.

[zip]: https://github.com/francescoromano1407-stack/matematica-su-misura-studenti/releases/download/v3.0.3/Matematica_modulare.zip
[apk]: https://github.com/francescoromano1407-stack/matematica-su-misura-studenti/releases/download/v3.0.3/Matematica-su-misura-3.0.3.apk
[versione]: https://github.com/francescoromano1407-stack/matematica-su-misura-studenti/releases/tag/v3.0.3
[impronte]: https://github.com/francescoromano1407-stack/matematica-su-misura-studenti/releases/download/v3.0.3/SHA256SUMS.txt
