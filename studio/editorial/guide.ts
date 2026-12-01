/** Contenuto della guida leggibile nel menu Contenuti dello Studio. */
export type GuideBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list' | 'orderedList' | 'checklist'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

export interface GuideSection {
  id: string;
  title: string;
  blocks: GuideBlock[];
}

export const editorialGuide: { title: string; intro: GuideBlock[]; sections: GuideSection[] } = {
  "title": "Guida per scrivere i nuovi articoli",
  "intro": [
    {
      "type": "paragraph",
      "text": "Gli articoli di **Asso è… La Strada Ci Insegna ODV** raccontano le attività, il lavoro dei volontari e gli incontri con il territorio. Questa guida accompagna la scrittura di un nuovo articolo: dalla raccolta delle informazioni al titolo, al testo e alla consegna nello Studio."
    },
    {
      "type": "paragraph",
      "text": "La voce è semplice, partecipe e concreta. Il lettore deve capire che cosa è successo, quale contributo ha dato l’associazione e che cosa rende riconoscibile l’esperienza raccontata."
    }
  ],
  "sections": [
    {
      "id": "editorial-guide-section-1",
      "title": "Prima di scrivere",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Chiedere a chi ha seguito l’attività le informazioni necessarie per raccontarla:"
        },
        {
          "type": "list",
          "items": [
            "Che cosa si è svolto, dove e quando.",
            "Che cosa hanno fatto i volontari e chi ha partecipato.",
            "Chi ha organizzato, collaborato o concesso il patrocinio.",
            "Uno o due dettagli concreti: un laboratorio, una consegna, un incontro, una fase del lavoro.",
            "Gli eventuali risultati disponibili, con il periodo a cui si riferiscono.",
            "Le fotografie utilizzabili, gli eventuali documenti e i collegamenti utili."
          ]
        },
        {
          "type": "paragraph",
          "text": "Si può partire da appunti, messaggi o da un post social, verificando con i referenti i punti poco chiari. Se manca un’informazione, chiederla oppure ometterla: non inventare numeri, persone, risultati o citazioni per completare il racconto."
        }
      ]
    },
    {
      "id": "editorial-guide-section-2",
      "title": "Come nominare l’associazione",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Nei nuovi articoli usare di norma **Asso è… La Strada Ci Insegna ODV**, con questa grafia e queste maiuscole. Il nome completo è il riferimento ordinario e va inserito almeno una volta nel testo, preferibilmente nell’apertura. Quando si nomina nuovamente l’associazione per esteso, mantenere la stessa forma."
        },
        {
          "type": "paragraph",
          "text": "Per rendere scorrevoli le frasi successive si possono usare «l’associazione», «i volontari» o «il gruppo», quando il soggetto è chiaro. Titolo e sommario possono concentrarsi sull’attività, senza ripetere necessariamente la denominazione completa."
        },
        {
          "type": "paragraph",
          "text": "La forma storica **«ASSO è…»** può comparire nelle citazioni e nei riferimenti d’epoca documentati. L’anno del passaggio alla denominazione attuale va indicato solo con un riscontro: non è una data accertata."
        }
      ]
    },
    {
      "id": "editorial-guide-section-3",
      "title": "Scegliere che cosa raccontare",
      "blocks": [
        {
          "type": "table",
          "headers": [
            "Contenuto",
            "Impostazione"
          ],
          "rows": [
            [
              "Servizio, visita, laboratorio, festa o incontro già svolto",
              "Raccontare il fatto e il contributo dei volontari in un articolo"
            ],
            [
              "Percorso con più incontri",
              "Spiegare le diverse tappe e il loro legame, in un racconto unitario quando pertinente"
            ],
            [
              "Appuntamento aperto al pubblico",
              "Usare la scheda evento per data, luogo e informazioni per partecipare; collegare un articolo pertinente che ne racconti lo svolgimento"
            ],
            [
              "Approfondimento pratico",
              "Affrontare un tema circoscritto, spiegandolo con chiarezza e citando fonti autorevoli aggiornate"
            ]
          ]
        },
        {
          "type": "paragraph",
          "text": "Un incontro interno o una distribuzione ordinaria possono essere raccontati come articoli. L’articolo deve essere comprensibile anche senza aprire Facebook o leggere una locandina."
        }
      ]
    },
    {
      "id": "editorial-guide-section-4",
      "title": "Voce e linguaggio",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Scrivere soprattutto in terza persona. Per le attività concluse usare normalmente il passato prossimo: «I volontari di Asso è… La Strada Ci Insegna ODV hanno preparato…». Il presente serve a spiegare un servizio o un argomento tuttora valido; il futuro riguarda attività effettivamente previste."
        },
        {
          "type": "paragraph",
          "text": "Il tono può essere caloroso, soprattutto nel ringraziamento, mantenendo al centro ciò che è accaduto. Il «noi» trova spazio nelle testimonianze attribuite e nei messaggi diretti dell’associazione; evitare di cambiare continuamente punto di vista nello stesso racconto."
        },
        {
          "type": "paragraph",
          "text": "Preferire verbi come preparare, raccogliere, cucinare, distribuire, accompagnare, leggere e ascoltare. Parole come «solidarietà», «inclusione» e «comunità» funzionano quando il testo mostra quale azione le esprime. Non occorre usarle tutte in ogni articolo."
        },
        {
          "type": "paragraph",
          "text": "Scrivere frasi chiare e paragrafi brevi. Evitare superlativi, toni solenni e affermazioni generiche come «un grande successo» o «una giornata indimenticabile», se il testo non offre elementi concreti. Descrivere la partecipazione e i risultati effettivamente conosciuti, senza attribuire emozioni o intenzioni alle persone."
        },
        {
          "type": "paragraph",
          "text": "Usare espressioni rispettose come «persone senza dimora», «persone con disabilità» e «famiglie sostenute», secondo il contesto. Dare spazio alle persone e alle loro azioni, evitando etichette pietistiche e dettagli personali non necessari."
        }
      ]
    },
    {
      "id": "editorial-guide-section-5",
      "title": "Scrivere titolo e sommario",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Il **titolo** deve far riconoscere l’attività. Può mettere in evidenza il progetto, il luogo, l’anno, l’edizione o un’azione specifica. Come riferimento, cercare una formula di 5–12 parole; la chiarezza conta più del numero esatto. Evitare titoli come «Ancora insieme» se non dicono quale esperienza viene raccontata."
        },
        {
          "type": "paragraph",
          "text": "Per le serie ricorrenti mantenere una formula riconoscibile. Per il Carnevale Sociale usare **«Carnevale Sociale [anno]»**, lasciando il tema dell’edizione al sommario o al testo. Verificare sempre la numerazione delle edizioni."
        },
        {
          "type": "paragraph",
          "text": "Il **sommario** è una frase autonoma, indicativamente di 15–30 parole. Aggiunge al titolo la notizia principale e deve funzionare anche da solo in una scheda. Può spiegare chi è stato coinvolto, quale attività si è svolta o quale risultato è disponibile. Non ripetere parola per parola titolo e apertura."
        },
        {
          "type": "table",
          "headers": [
            "Formula generica",
            "Traccia più informativa"
          ],
          "rows": [
            [
              "«Una giornata di solidarietà»",
              "«Raccolta alimentare a [luogo]: il contributo dei volontari»"
            ],
            [
              "«Insieme per i giovani»",
              "«[Progetto]: gli studenti partecipano a [attività]»"
            ],
            [
              "«Un grande successo per l’associazione»",
              "«[Iniziativa]: realizzato [risultato verificato]»"
            ]
          ]
        },
        {
          "type": "paragraph",
          "text": "Le parentesi indicano informazioni da completare con dati reali, non formule da pubblicare."
        }
      ]
    },
    {
      "id": "editorial-guide-section-6",
      "title": "Costruire il testo",
      "blocks": [
        {
          "type": "paragraph",
          "text": "La forma ordinaria è un racconto di **2–4 paragrafi**. Una notizia breve può stare in circa 50–100 parole; un racconto più articolato in 100–250. Un percorso o un premio possono richiedere più spazio. Per una notizia minima basta anche un solo paragrafo: non aggiungere frasi per raggiungere una lunghezza prefissata."
        },
        {
          "type": "orderedList",
          "items": [
            "**Apertura:** presentare l’attività, il luogo, la data o il periodo e il ruolo dell’associazione. Distribuire le informazioni nelle prime frasi se l’apertura diventa troppo lunga.",
            "**Svolgimento:** descrivere una o due azioni specifiche. Distinguere il contributo dei volontari da quello degli organizzatori e dei partner.",
            "**Conclusione:** indicare un esito documentato, la destinazione degli aiuti, una tappa successiva effettiva o un ringraziamento pertinente. Se il racconto è già completo, concludere sull’ultima azione."
          ]
        },
        {
          "type": "paragraph",
          "text": "La chiusura deve appartenere a quell’esperienza. Prima di scrivere «un’occasione di incontro e condivisione», chiedersi quale informazione aggiunge. Nei racconti annuali cercare il dettaglio di quell’edizione, senza ricopiare la conclusione dell’anno precedente."
        },
        {
          "type": "paragraph",
          "text": "Usare sottotitoli ed elenchi quando aiutano a leggere un contenuto lungo. In un premio, per esempio, il racconto può essere seguito dall’elenco dei premiati. Riportare le presenze istituzionali nella misura utile a comprendere l’iniziativa."
        }
      ]
    },
    {
      "id": "editorial-guide-section-7",
      "title": "Verificare nomi, date e risultati",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Riprendere i nomi delle iniziative dallo Studio. Usare **Fantassoè** come grafia corrente e «Municipalità 3» come riferimento ordinario. Scrivere per esteso i luoghi alla prima occorrenza. I ruoli comuni, come «presidente» e «volontario», hanno la minuscola; i nomi propri e le denominazioni ufficiali mantengono la loro grafia."
        },
        {
          "type": "paragraph",
          "text": "Scrivere date leggibili come «12 maggio [anno]». La data dell’attività va nel racconto; la data di pubblicazione indica quando l’articolo viene pubblicato. Le due possono differire. Per un percorso indicare il periodo e le date delle singole tappe solo quando sono conosciute."
        },
        {
          "type": "paragraph",
          "text": "Distinguere chi organizza da chi partecipa, collabora o concede il patrocinio. Riportare incarichi e qualifiche pertinenti all’attività. Conservare fedelmente le citazioni, attribuendole alla persona che le ha pronunciate."
        },
        {
          "type": "paragraph",
          "text": "Ogni numero deve avere un significato preciso: persone, famiglie, pacchi, chilogrammi e somme raccolte sono dati diversi. Indicare il periodo di riferimento e la provenienza del dato. Per il Banco Alimentare utilizzare i dati verificati dal referente dell’attività, senza trasformare una singola distribuzione in un totale annuale."
        },
        {
          "type": "paragraph",
          "text": "Negli approfondimenti pratici verificare l’attualità delle indicazioni e collegare la fonte autorevole vicino all’affermazione che sostiene. Una locandina documenta il programma annunciato; per raccontare ciò che è effettivamente avvenuto servono informazioni sullo svolgimento."
        }
      ]
    },
    {
      "id": "editorial-guide-section-8",
      "title": "Scegliere le fotografie",
      "blocks": [
        {
          "type": "paragraph",
          "text": "Scegliere un’immagine principale pertinente e leggibile anche in piccolo. Per la galleria selezionare momenti diversi: una scena generale, il lavoro dei volontari, un’attività e qualche dettaglio utile. Evitare foto quasi identiche e immagini che non appartengono all’esperienza raccontata."
        },
        {
          "type": "paragraph",
          "text": "Verificare diritti e consensi necessari prima della pubblicazione, con attenzione ai minori e alle situazioni di fragilità. Preferire JPG o WebP, circa 2000 px sul lato lungo. Lo Studio consente fino a **sei immagini in galleria**, oltre all’immagine principale, e un massimo di **5 MB per immagine**."
        },
        {
          "type": "paragraph",
          "text": "Le informazioni indispensabili devono comparire nel testo anche quando sono presenti nelle fotografie o nella locandina."
        }
      ]
    },
    {
      "id": "editorial-guide-section-9",
      "title": "Compilare e consegnare l’articolo nello Studio",
      "blocks": [
        {
          "type": "paragraph",
          "text": "In cima al menu Articoli trovi “In evidenza”: raccoglie i racconti selezionati per la home, così puoi controllarli e aggiornare la scelta. Gli elenchi mostrano gli articoli in ordine di data di pubblicazione, con il più recente in alto. Trovi “Tutti gli articoli”, “Per iniziativa” e “Senza iniziativa”. Se crei un articolo dalla lista di un’iniziativa, il collegamento è già compilato. La guida editoriale è sempre raggiungibile dal menu Contenuti."
        },
        {
          "type": "paragraph",
          "text": "I campi sono divisi in Testo, Fotografie, Collegamenti e Pubblicazione. La data di pubblicazione è obbligatoria; i suggerimenti accanto ai campi richiamano i criteri di questa guida."
        },
        {
          "type": "paragraph",
          "text": "Inserire titolo, sommario, testo, immagine principale e data di pubblicazione. Nella parte breve dell’URL scrivere poche parole riconoscibili, senza il prefisso della data: lo aggiunge il sito."
        },
        {
          "type": "paragraph",
          "text": "Collegare almeno un’iniziativa pertinente e, quando presente, l’evento raccontato. **Giochi senza barriere** e **La strada ci insegna** sono iniziative distinte, anche se durante la manifestazione viene proposto un laboratorio di educazione stradale. I racconti del progetto CSV vanno in **Scuola e volontariato** e devono descrivere il percorso con più incontri; non vanno collegati all’iniziativa **Banco Alimentare**, che può restare citata nel testo come argomento o attività."
        },
        {
          "type": "paragraph",
          "text": "Aggiungere un collegamento al post Facebook se offre un approfondimento o uno spazio di discussione. Inserire inviti a partecipare o sostenere le attività quando sono pertinenti, con recapiti e collegamenti attuali. Controllare le informazioni pratiche prima della consegna."
        },
        {
          "type": "paragraph",
          "text": "Rileggere i campi compilati e controllare titolo, sommario, testo, fotografie e collegamenti. Salvare la bozza per la revisione e distinguere la consegna dalla pubblicazione: pubblicare su Sanity e aggiornare il sito statico sono passaggi separati, da eseguire secondo le autorizzazioni concordate."
        }
      ]
    },
    {
      "id": "editorial-guide-section-10",
      "title": "Traccia per un nuovo articolo",
      "blocks": [
        {
          "type": "paragraph",
          "text": "**Titolo:** [Attività] + [luogo, anno o dettaglio che la distingue]."
        },
        {
          "type": "paragraph",
          "text": "**Sommario:** [Azione principale] + [persone coinvolte o esito documentato]."
        },
        {
          "type": "paragraph",
          "text": "**Apertura:** Il [data], i volontari di Asso è… La Strada Ci Insegna ODV hanno [azione] a [luogo], nell’ambito di [iniziativa]."
        },
        {
          "type": "paragraph",
          "text": "**Svolgimento:** [Che cosa hanno fatto concretamente]. [Con chi hanno collaborato]. [Uno o due dettagli dell’esperienza]."
        },
        {
          "type": "paragraph",
          "text": "**Conclusione:** [Risultato o destinazione degli aiuti, se documentati]. [Eventuale ringraziamento o prossima tappa confermata]."
        },
        {
          "type": "paragraph",
          "text": "Per un progetto con più incontri, sostituire la singola data con il periodo e organizzare lo svolgimento per tappe. La traccia va trasformata in un racconto naturale: omettere le parti per cui non ci sono informazioni."
        }
      ]
    },
    {
      "id": "editorial-guide-section-11",
      "title": "Controllo prima della consegna",
      "blocks": [
        {
          "type": "checklist",
          "items": [
            "Il nome dell’associazione segue la denominazione completa attuale e la grafia concordata.",
            "Il titolo identifica l’attività; anno ed eventuale numero dell’edizione sono corretti.",
            "Il sommario aggiunge una notizia ed è comprensibile da solo.",
            "Il testo spiega il contributo dei volontari con azioni e dettagli concreti.",
            "Date, nomi, ruoli, partner, citazioni e numeri sono verificati.",
            "La conclusione aggiunge informazioni e non ripete una formula generica.",
            "Fotografie, collegamenti alle iniziative ed eventuale evento sono pertinenti.",
            "Le informazioni pratiche e gli eventuali inviti sono aggiornati.",
            "Le parti dubbie sono state chiarite con il referente oppure omesse."
          ]
        }
      ]
    }
  ]
};
