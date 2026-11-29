import json
import random
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ["fr", "en", "de"]
rng = random.Random(20261129)

DATA = {
    "sports": """
EASY|Combien de joueurs une équipe de football aligne-t-elle normalement au coup d'envoi ?|How many players does a football team normally field at kickoff?|Wie viele Spieler hat eine Fußballmannschaft normalerweise beim Anstoß?|11|9|10|12
EASY|Combien de points vaut un lancer franc au basketball ?|How many points is a basketball free throw worth?|Wie viele Punkte zählt ein Freiwurf beim Basketball?|1|2|3|4
EASY|Combien d'anneaux figurent sur le symbole olympique ?|How many rings are in the Olympic symbol?|Wie viele Ringe hat das olympische Symbol?|5|4|6|7
EASY|Dans quel sport utilise-t-on un volant ?|Which sport uses a shuttlecock?|Bei welcher Sportart verwendet man einen Federball?|Badminton|Tennis|Squash|Golf
EASY|Sur quelle surface se joue traditionnellement Wimbledon ?|What surface is traditionally used at Wimbledon?|Auf welchem Belag wird in Wimbledon traditionell gespielt?|Gazon~Grass~Rasen|Terre battue~Clay~Sandplatz|Béton~Concrete~Beton|Sable~Sand~Sand
MEDIUM|Quelle est la distance officielle d'un marathon en kilomètres ?|What is the official marathon distance in kilometres?|Wie lang ist ein Marathon offiziell in Kilometern?|42,195~42.195~42,195|40|41,5~41.5~41,5|45
MEDIUM|Quel pays a remporté la Coupe du monde masculine de football en 2010 ?|Which country won the men's 2010 FIFA World Cup?|Welches Land gewann die Fußball-WM der Männer 2010?|Espagne~Spain~Spanien|Allemagne~Germany~Deutschland|Brésil~Brazil~Brasilien|Pays-Bas~Netherlands~Niederlande
MEDIUM|Combien de disciplines comporte un décathlon ?|How many events are in a decathlon?|Wie viele Disziplinen umfasst ein Zehnkampf?|10|7|8|12
MEDIUM|Quel pays a accueilli les Jeux olympiques d'été de 2000 ?|Which country hosted the 2000 Summer Olympics?|Welches Land war Gastgeber der Olympischen Sommerspiele 2000?|Australie~Australia~Australien|Grèce~Greece~Griechenland|Japon~Japan~Japan|Canada~Canada~Kanada
MEDIUM|Combien de joueurs par équipe sont simultanément sur le terrain au volleyball en salle ?|How many players per team are on an indoor volleyball court?|Wie viele Spieler einer Mannschaft stehen beim Hallenvolleyball auf dem Feld?|6|5|7|8
HARD|Quel pays a remporté la première Coupe du monde masculine de football en 1930 ?|Which country won the first men's FIFA World Cup in 1930?|Welches Land gewann 1930 die erste Fußball-WM der Männer?|Uruguay|Argentine~Argentina~Argentinien|Italie~Italy~Italien|Brésil~Brazil~Brasilien
HARD|En quelle année se sont déroulés les premiers Jeux olympiques modernes ?|In which year were the first modern Olympic Games held?|In welchem Jahr fanden die ersten modernen Olympischen Spiele statt?|1896|1900|1888|1904
HARD|Quel pays a accueilli les Jeux olympiques d'hiver de 1994 ?|Which country hosted the 1994 Winter Olympics?|Welches Land war Gastgeber der Olympischen Winterspiele 1994?|Norvège~Norway~Norwegen|Suède~Sweden~Schweden|Autriche~Austria~Österreich|France~France~Frankreich
HARD|Quel athlète a remporté quatre médailles d'or aux Jeux olympiques de Berlin en 1936 ?|Which athlete won four gold medals at the 1936 Berlin Olympics?|Welcher Athlet gewann 1936 in Berlin vier olympische Goldmedaillen?|Jesse Owens|Carl Lewis|Paavo Nurmi|Emil Zátopek
HARD|Combien de mètres mesure un tour de piste standard en athlétisme extérieur, au couloir intérieur ?|How many metres is one lap of a standard outdoor athletics track in lane one?|Wie viele Meter misst eine Runde auf einer Standard-Leichtathletikbahn im Innenbereich der ersten Bahn?|400|350|450|500
""",
    "animals-nature": """
EASY|Combien de pattes possède une araignée adulte typique ?|How many legs does a typical adult spider have?|Wie viele Beine hat eine typische ausgewachsene Spinne?|8|6|10|12
EASY|Quel animal est le plus grand mammifère vivant ?|Which animal is the largest living mammal?|Welches Tier ist das größte lebende Säugetier?|Baleine bleue~Blue whale~Blauwal|Éléphant d'Afrique~African elephant~Afrikanischer Elefant|Orque~Orca~Orca|Girafe~Giraffe~Giraffe
EASY|Quel animal produit naturellement la soie utilisée dans la sériciculture traditionnelle ?|Which animal naturally produces silk used in traditional sericulture?|Welches Tier produziert die in der traditionellen Seidenzucht verwendete Seide?|Ver à soie~Silkworm~Seidenraupe|Abeille~Bee~Biene|Fourmi~Ant~Ameise|Criquet~Locust~Heuschrecke
EASY|Quel groupe d'animaux comprend les grenouilles ?|Which animal group includes frogs?|Zu welcher Tiergruppe gehören Frösche?|Amphibiens~Amphibians~Amphibien|Reptiles~Reptiles~Reptilien|Mammifères~Mammals~Säugetiere|Oiseaux~Birds~Vögel
EASY|Combien de pattes possède normalement un insecte adulte ?|How many legs does an adult insect normally have?|Wie viele Beine hat ein ausgewachsenes Insekt normalerweise?|6|4|8|10
MEDIUM|Combien de cœurs possède une pieuvre ?|How many hearts does an octopus have?|Wie viele Herzen hat ein Oktopus?|3|1|2|4
MEDIUM|Quel est le plus grand oiseau vivant en hauteur ?|Which is the tallest living bird?|Welcher lebende Vogel ist am größten in Bezug auf seine Körperhöhe?|Autruche~Ostrich~Strauß|Émeu~Emu~Emu|Casoar~Cassowary~Kasuar|Manchot empereur~Emperor penguin~Kaiserpinguin
MEDIUM|Quel pigment contribue principalement à la coloration verte des feuilles ?|Which pigment mainly gives leaves their green colour?|Welcher Farbstoff verleiht Blättern hauptsächlich ihre grüne Farbe?|Chlorophylle~Chlorophyll~Chlorophyll|Mélanine~Melanin~Melanin|Hémoglobine~Hemoglobin~Hämoglobin|Kératine~Keratin~Keratin
MEDIUM|À quel groupe appartiennent les dauphins ?|Which group do dolphins belong to?|Zu welcher Tiergruppe gehören Delfine?|Mammifères~Mammals~Säugetiere|Poissons~Fish~Fische|Reptiles~Reptiles~Reptilien|Amphibiens~Amphibians~Amphibien
MEDIUM|Quel mammifère australien possède un bec et pond des œufs ?|Which Australian mammal has a bill and lays eggs?|Welches australische Säugetier besitzt einen Schnabel und legt Eier?|Ornithorynque~Platypus~Schnabeltier|Koala|Wombat|Kangourou~Kangaroo~Känguru
HARD|À quel ordre de mammifères appartiennent les chauves-souris ?|Which mammalian order includes bats?|Zu welcher Säugetierordnung gehören Fledermäuse?|Chiroptères~Chiroptera~Fledertiere|Primates~Primates~Primaten|Rongeurs~Rodentia~Nagetiere|Carnivores~Carnivora~Raubtiere
HARD|Quel genre biologique comprend les lions et les tigres ?|Which biological genus includes lions and tigers?|Zu welcher biologischen Gattung gehören Löwen und Tiger?|Panthera|Felis|Canis|Lynx
HARD|Quelle substance constitue principalement les aiguillons des porcs-épics ?|What substance mainly forms porcupine quills?|Aus welchem Stoff bestehen die Stacheln von Stachelschweinen hauptsächlich?|Kératine~Keratin~Keratin|Cellulose~Cellulose~Zellulose|Chitine~Chitin~Chitin|Amidon~Starch~Stärke
HARD|Quel terme désigne les animaux principalement actifs à l'aube et au crépuscule ?|What term describes animals mainly active at dawn and dusk?|Wie bezeichnet man Tiere, die hauptsächlich in der Morgen- und Abenddämmerung aktiv sind?|Crépusculaires~Crepuscular~Dämmerungsaktiv|Diurnes~Diurnal~Tagaktiv|Nocturnes~Nocturnal~Nachtaktiv|Aquatiques~Aquatic~Aquatisch
HARD|Quel nom désigne le groupe de mammifères qui pondent des œufs ?|What is the name of the group of egg-laying mammals?|Wie heißt die Gruppe der eierlegenden Säugetiere?|Monotrèmes~Monotremes~Kloakentiere|Marsupiaux~Marsupials~Beuteltiere|Primates~Primates~Primaten|Cétacés~Cetaceans~Wale
"""
}


DATA.update({
    "food-cuisine": """
EASY|De quel pays le sushi est-il originaire ?|Which country is sushi associated with historically?|Aus welchem Land stammt Sushi?|Japon~Japan~Japan|Italie~Italy~Italien|Mexique~Mexico~Mexiko|Grèce~Greece~Griechenland
EASY|Quel fruit est l'ingrédient principal du guacamole ?|Which fruit is the main ingredient in guacamole?|Welche Frucht ist die Hauptzutat von Guacamole?|Avocat~Avocado~Avocado|Mangue~Mango~Mango|Banane~Banana~Banane|Pomme~Apple~Apfel
EASY|Quelle céréale sert principalement à fabriquer le risotto ?|Which grain is mainly used to make risotto?|Welches Getreide wird hauptsächlich für Risotto verwendet?|Riz~Rice~Reis|Blé~Wheat~Weizen|Maïs~Corn~Mais|Orge~Barley~Gerste
EASY|Quel ingrédient donne au chocolat son goût caractéristique ?|Which ingredient gives chocolate its characteristic flavour?|Welche Zutat verleiht Schokolade ihren typischen Geschmack?|Cacao~Cocoa~Kakao|Vanille~Vanilla~Vanille|Cannelle~Cinnamon~Zimt|Café~Coffee~Kaffee
EASY|À quelle cuisine associe-t-on traditionnellement la paella ?|Which cuisine is traditionally associated with paella?|Zu welcher Küche gehört traditionell die Paella?|Espagnole~Spanish~Spanisch|Japonaise~Japanese~Japanisch|Indienne~Indian~Indisch|Allemande~German~Deutsch
MEDIUM|Quelle légumineuse constitue la base du houmous traditionnel ?|Which legume is the main ingredient of traditional hummus?|Welche Hülsenfrucht ist die Hauptzutat von traditionellem Hummus?|Pois chiche~Chickpea~Kichererbse|Lentille~Lentil~Linse|Soja~Soybean~Sojabohne|Haricot rouge~Kidney bean~Kidneybohne
MEDIUM|Quel ingrédient est utilisé pour préparer le tahini ?|Which ingredient is used to make tahini?|Aus welcher Zutat wird Tahini hergestellt?|Sésame~Sesame~Sesam|Amande~Almond~Mandel|Noisette~Hazelnut~Haselnuss|Tournesol~Sunflower~Sonnenblume
MEDIUM|Quelle herbe domine dans le pesto alla genovese ?|Which herb is central to pesto alla genovese?|Welches Kraut ist die Hauptzutat von Pesto alla Genovese?|Basilic~Basil~Basilikum|Menthe~Mint~Minze|Thym~Thyme~Thymian|Romarin~Rosemary~Rosmarin
MEDIUM|Quel fromage est traditionnellement utilisé dans le tiramisu ?|Which cheese is traditionally used in tiramisu?|Welcher Käse wird traditionell für Tiramisu verwendet?|Mascarpone|Gouda|Feta|Cheddar
MEDIUM|Quel tubercule est utilisé pour préparer le gari en Afrique de l'Ouest ?|Which root crop is used to make gari in West Africa?|Welche Wurzelpflanze wird in Westafrika für Gari verwendet?|Manioc~Cassava~Maniok|Pomme de terre~Potato~Kartoffel|Igname~Yam~Yams|Patate douce~Sweet potato~Süßkartoffel
HARD|De quelle partie du crocus provient le safran ?|Which part of the crocus produces saffron?|Aus welchem Teil des Krokus wird Safran gewonnen?|Stigmates~Stigmas~Narben|Racines~Roots~Wurzeln|Feuilles~Leaves~Blätter|Graines~Seeds~Samen
HARD|Quelle légumineuse est fermentée pour produire le tempeh traditionnel ?|Which legume is fermented to make traditional tempeh?|Welche Hülsenfrucht wird für traditionelles Tempeh fermentiert?|Soja~Soybean~Sojabohne|Pois~Pea~Erbse|Lentille~Lentil~Linse|Fève~Broad bean~Ackerbohne
HARD|Quel terme désigne le beurre clarifié traditionnel de la cuisine indienne ?|What is traditional Indian clarified butter called?|Wie heißt traditionelles indisches Butterschmalz?|Ghee|Miso|Tofu|Dashi
HARD|Quel nom porte le goût associé notamment au glutamate ?|Which taste is associated particularly with glutamate?|Welche Geschmacksrichtung wird besonders mit Glutamat verbunden?|Umami|Acide~Sour~Sauer|Sucré~Sweet~Süß|Amer~Bitter~Bitter
HARD|Quelle céréale est utilisée dans le boulgour traditionnel ?|Which grain is used to make traditional bulgur?|Aus welchem Getreide wird traditioneller Bulgur hergestellt?|Blé~Wheat~Weizen|Riz~Rice~Reis|Avoine~Oats~Hafer|Seigle~Rye~Roggen
""",
    "economics": """
EASY|Comment appelle-t-on une hausse générale et durable des prix ?|What is a sustained general rise in prices called?|Wie nennt man einen anhaltenden allgemeinen Preisanstieg?|Inflation|Déflation~Deflation~Deflation|Exportation~Export~Export|Privatisation~Privatization~Privatisierung
EASY|Comment appelle-t-on la vente de biens vers l'étranger ?|What is the sale of goods abroad called?|Wie nennt man den Verkauf von Waren ins Ausland?|Exportation~Export~Export|Importation~Import~Import|Épargne~Saving~Sparen|Consommation~Consumption~Konsum
EASY|Quelle monnaie est utilisée au Japon ?|Which currency is used in Japan?|Welche Währung wird in Japan verwendet?|Yen|Won|Dollar|Roupie~Rupee~Rupie
EASY|Comment appelle-t-on l'argent conservé pour une utilisation future ?|What is money set aside for future use called?|Wie nennt man Geld, das für später zurückgelegt wird?|Épargne~Savings~Ersparnisse|Dette~Debt~Schulden|Impôt~Tax~Steuer|Dépense~Expense~Ausgabe
EASY|Quel document présente des recettes et des dépenses prévues ?|Which document sets out planned income and expenses?|Welches Dokument enthält geplante Einnahmen und Ausgaben?|Budget|Passeport~Passport~Reisepass|Diplôme~Diploma~Diplom|Brevet~Patent~Patent
MEDIUM|Que mesure principalement le produit intérieur brut ?|What does gross domestic product primarily measure?|Was misst das Bruttoinlandsprodukt hauptsächlich?|Production économique~Economic output~Wirtschaftsleistung|Population~Population~Bevölkerung|Superficie~Land area~Fläche|Espérance de vie~Life expectancy~Lebenserwartung
MEDIUM|Comment appelle-t-on un marché dominé par un vendeur unique ?|What is a market with a single seller called?|Wie nennt man einen Markt mit nur einem Anbieter?|Monopole~Monopoly~Monopol|Oligopole~Oligopoly~Oligopol|Concurrence parfaite~Perfect competition~Vollkommener Wettbewerb|Monopsone~Monopsony~Monopson
MEDIUM|Quelle institution conduit la politique monétaire de la zone euro ?|Which institution conducts monetary policy in the euro area?|Welche Institution betreibt die Geldpolitik im Euroraum?|BCE~ECB~EZB|ONU~UN~UNO|OMC~WTO~WTO|UNESCO
MEDIUM|Comment appelle-t-on une baisse générale et durable des prix ?|What is a sustained general fall in prices called?|Wie nennt man einen anhaltenden allgemeinen Preisrückgang?|Déflation~Deflation~Deflation|Inflation|Croissance~Growth~Wachstum|Urbanisation~Urbanization~Urbanisierung
MEDIUM|Quel terme désigne une part de propriété dans une société par actions ?|Which term describes an ownership share in a corporation?|Wie nennt man einen Eigentumsanteil an einer Aktiengesellschaft?|Action~Share~Aktie|Obligation~Bond~Anleihe|Facture~Invoice~Rechnung|Salaire~Salary~Gehalt
HARD|Quel terme désigne la valeur de la meilleure alternative abandonnée lors d'un choix ?|What is the value of the best alternative forgone called?|Wie nennt man den Wert der besten entgangenen Alternative?|Coût d'opportunité~Opportunity cost~Opportunitätskosten|Coût fixe~Fixed cost~Fixkosten|Coût irrécupérable~Sunk cost~Versunkene Kosten|Coût moyen~Average cost~Durchschnittskosten
HARD|Quel économiste est associé à la théorie classique des avantages comparatifs ?|Which economist is associated with the classical theory of comparative advantage?|Welcher Ökonom wird mit der klassischen Theorie komparativer Vorteile verbunden?|David Ricardo|John Maynard Keynes|Milton Friedman|Alfred Marshall
HARD|Quel indicateur mesure couramment les inégalités de revenus ?|Which indicator commonly measures income inequality?|Welcher Indikator misst häufig die Einkommensungleichheit?|Coefficient de Gini~Gini coefficient~Gini-Koeffizient|Indice des prix~Price index~Preisindex|Taux directeur~Policy rate~Leitzins|Taux de change~Exchange rate~Wechselkurs
HARD|Comment appelle-t-on la coexistence d'une forte inflation et d'une stagnation économique ?|What is the coexistence of high inflation and economic stagnation called?|Wie nennt man das gleichzeitige Auftreten hoher Inflation und wirtschaftlicher Stagnation?|Stagflation|Déflation~Deflation~Deflation|Expansion|Désinflation~Disinflation~Disinflation
HARD|Comment appelle-t-on un marché comportant un acheteur unique ?|What is a market with a single buyer called?|Wie nennt man einen Markt mit nur einem Nachfrager?|Monopsone~Monopsony~Monopson|Monopole~Monopoly~Monopol|Oligopole~Oligopoly~Oligopol|Duopole~Duopoly~Duopol
""",
    "music": """
EASY|Combien de touches possède un piano moderne standard ?|How many keys does a standard modern piano have?|Wie viele Tasten hat ein modernes Standardklavier?|88|66|72|100
EASY|Quel instrument possède généralement six cordes dans sa version classique ?|Which instrument typically has six strings in its classical version?|Welches Instrument hat in seiner klassischen Ausführung normalerweise sechs Saiten?|Guitare~Guitar~Gitarre|Violon~Violin~Violine|Violoncelle~Cello~Violoncello|Harpe~Harp~Harfe
EASY|Combien de cordes possède normalement un violon ?|How many strings does a standard violin have?|Wie viele Saiten hat eine gewöhnliche Violine?|4|5|6|8
EASY|Quel instrument appartient à la famille des cuivres ?|Which instrument belongs to the brass family?|Welches Instrument gehört zu den Blechblasinstrumenten?|Trompette~Trumpet~Trompete|Clarinette~Clarinet~Klarinette|Violon~Violin~Violine|Flûte~Flute~Flöte
EASY|Quel terme désigne la vitesse d'exécution musicale ?|Which term describes the speed of musical performance?|Welcher Begriff bezeichnet die Geschwindigkeit eines Musikstücks?|Tempo|Timbre~Timbre~Klangfarbe|Mélodie~Melody~Melodie|Harmonie~Harmony~Harmonie
MEDIUM|Qui a composé Les Quatre Saisons ?|Who composed The Four Seasons?|Wer komponierte Die vier Jahreszeiten?|Antonio Vivaldi|Johann Sebastian Bach|Franz Schubert|Johannes Brahms
MEDIUM|Quel pays est associé à la naissance du reggae ?|Which country is associated with the origins of reggae?|In welchem Land entstand Reggae?|Jamaïque~Jamaica~Jamaika|Cuba|Brésil~Brazil~Brasilien|Canada~Canada~Kanada
MEDIUM|Qui a composé la Neuvième Symphonie contenant l'Ode à la joie ?|Who composed the Ninth Symphony containing Ode to Joy?|Wer komponierte die Neunte Sinfonie mit der Ode an die Freude?|Ludwig van Beethoven|Joseph Haydn|Frédéric Chopin|Richard Wagner
MEDIUM|Quelle indication musicale signifie doux ou peu sonore ?|Which musical marking means soft or quiet?|Welche musikalische Bezeichnung bedeutet leise?|Piano|Forte|Presto|Allegro
MEDIUM|Quel instrument a été inventé par Adolphe Sax ?|Which instrument was invented by Adolphe Sax?|Welches Instrument wurde von Adolphe Sax erfunden?|Saxophone~Saxophone~Saxofon|Hautbois~Oboe~Oboe|Basson~Bassoon~Fagott|Accordéon~Accordion~Akkordeon
HARD|Qui a composé Le Sacre du printemps ?|Who composed The Rite of Spring?|Wer komponierte Le Sacre du printemps?|Igor Stravinsky|Maurice Ravel|Claude Debussy|Sergei Rachmaninoff
HARD|Qui a composé l'opéra La Flûte enchantée ?|Who composed the opera The Magic Flute?|Wer komponierte die Oper Die Zauberflöte?|Wolfgang Amadeus Mozart|Giuseppe Verdi|Giacomo Puccini|Richard Wagner
HARD|Combien de demi-tons contient une octave dans le tempérament égal à douze sons ?|How many semitones are in an octave in twelve-tone equal temperament?|Wie viele Halbtöne umfasst eine Oktave in der zwölfstufigen gleichstufigen Stimmung?|12|8|10|16
HARD|Quel compositeur a écrit les Variations Goldberg ?|Who composed the Goldberg Variations?|Wer komponierte die Goldberg-Variationen?|Johann Sebastian Bach|Robert Schumann|Franz Liszt|Anton Bruckner
HARD|Quel terme indique une augmentation progressive du volume sonore ?|Which musical term indicates a gradual increase in loudness?|Welcher musikalische Begriff bezeichnet eine allmähliche Zunahme der Lautstärke?|Crescendo|Diminuendo|Staccato|Legato
""",
    "arts-literature": """
EASY|Qui a peint La Joconde ?|Who painted the Mona Lisa?|Wer malte die Mona Lisa?|Léonard de Vinci~Leonardo da Vinci~Leonardo da Vinci|Pablo Picasso|Claude Monet|Rembrandt
EASY|Qui a écrit Le Petit Prince ?|Who wrote The Little Prince?|Wer schrieb Der kleine Prinz?|Antoine de Saint-Exupéry|Jules Verne|Victor Hugo|Alexandre Dumas
EASY|Qui a écrit Roméo et Juliette ?|Who wrote Romeo and Juliet?|Wer schrieb Romeo und Julia?|William Shakespeare|Charles Dickens|Oscar Wilde|Mark Twain
EASY|Quel art consiste à créer des œuvres en trois dimensions dans la pierre ou le bois ?|Which art involves creating three-dimensional works in stone or wood?|Welche Kunstform gestaltet dreidimensionale Werke aus Stein oder Holz?|Sculpture~Sculpture~Bildhauerei|Peinture~Painting~Malerei|Poésie~Poetry~Dichtung|Photographie~Photography~Fotografie
EASY|Qui a écrit Les Misérables ?|Who wrote Les Misérables?|Wer schrieb Die Elenden?|Victor Hugo|Émile Zola|Honoré de Balzac|Gustave Flaubert
MEDIUM|Qui a peint La Nuit étoilée de 1889 ?|Who painted The Starry Night in 1889?|Wer malte 1889 Die Sternennacht?|Vincent van Gogh|Paul Cézanne|Claude Monet|Edgar Degas
MEDIUM|Qui a écrit Don Quichotte ?|Who wrote Don Quixote?|Wer schrieb Don Quijote?|Miguel de Cervantes|Federico García Lorca|Dante Alighieri|Homer
MEDIUM|Quel artiste a peint Guernica ?|Which artist painted Guernica?|Welcher Künstler malte Guernica?|Pablo Picasso|Salvador Dalí|Joan Miró|Henri Matisse
MEDIUM|Qui a écrit le roman 1984 ?|Who wrote the novel Nineteen Eighty-Four?|Wer schrieb den Roman 1984?|George Orwell|Aldous Huxley|H. G. Wells|J. R. R. Tolkien
MEDIUM|Qui a écrit Faust, première partie, publiée en 1808 ?|Who wrote Faust, Part One, published in 1808?|Wer schrieb den 1808 veröffentlichten ersten Teil von Faust?|Johann Wolfgang von Goethe|Friedrich Schiller|Heinrich Heine|Thomas Mann
HARD|Qui a peint La Jeune Fille à la perle ?|Who painted Girl with a Pearl Earring?|Wer malte Das Mädchen mit dem Perlenohrring?|Johannes Vermeer|Rembrandt|Jan van Eyck|Peter Paul Rubens
HARD|Qui a écrit Le Monde s'effondre ?|Who wrote Things Fall Apart?|Wer schrieb Alles zerfällt?|Chinua Achebe|Wole Soyinka|Ngũgĩ wa Thiong'o|Léopold Sédar Senghor
HARD|Qui a écrit Cent ans de solitude ?|Who wrote One Hundred Years of Solitude?|Wer schrieb Hundert Jahre Einsamkeit?|Gabriel García Márquez|Jorge Luis Borges|Mario Vargas Llosa|Julio Cortázar
HARD|Quel peintre a réalisé La Persistance de la mémoire en 1931 ?|Who painted The Persistence of Memory in 1931?|Wer malte 1931 Die Beständigkeit der Erinnerung?|Salvador Dalí|René Magritte|Max Ernst|Paul Klee
HARD|Qui a écrit le roman Le Procès ?|Who wrote the novel The Trial?|Wer schrieb den Roman Der Prozess?|Franz Kafka|Hermann Hesse|Bertolt Brecht|Stefan Zweig
""",
    "society-cultures": """
EASY|Combien de jours compte une semaine dans le calendrier grégorien ?|How many days are in a Gregorian calendar week?|Wie viele Tage hat eine Woche im gregorianischen Kalender?|7|5|6|8
EASY|Quelle langue est principalement parlée au Brésil ?|Which language is predominantly spoken in Brazil?|Welche Sprache wird in Brasilien überwiegend gesprochen?|Portugais~Portuguese~Portugiesisch|Espagnol~Spanish~Spanisch|Italien~Italian~Italienisch|Français~French~Französisch
EASY|Quel pays est associé à la tradition de l'origami ?|Which country is associated with the tradition of origami?|Mit welchem Land wird Origami traditionell verbunden?|Japon~Japan~Japan|Égypte~Egypt~Ägypten|Canada~Canada~Kanada|Mexique~Mexico~Mexiko
EASY|Dans quelle ville se déroule traditionnellement la célèbre Oktoberfest bavaroise ?|Which city hosts the famous Bavarian Oktoberfest?|In welcher Stadt findet das berühmte bayerische Oktoberfest statt?|Munich~Munich~München|Berlin|Hambourg~Hamburg~Hamburg|Cologne~Cologne~Köln
EASY|Quel jour suit le 31 décembre dans le calendrier grégorien ?|Which day follows December 31 in the Gregorian calendar?|Welcher Tag folgt im gregorianischen Kalender auf den 31. Dezember?|1er janvier~January 1~1. Januar|2 janvier~January 2~2. Januar|1er février~February 1~1. Februar|30 décembre~December 30~30. Dezember
MEDIUM|Quel système d'écriture tactile utilise des points en relief ?|Which tactile writing system uses raised dots?|Welches taktile Schriftsystem verwendet erhabene Punkte?|Braille|Morse|Cyrillique~Cyrillic~Kyrillisch|Latin~Latin~Lateinisch
MEDIUM|Quel pays est particulièrement associé à la tradition du flamenco ?|Which country is particularly associated with flamenco?|Mit welchem Land wird Flamenco besonders verbunden?|Espagne~Spain~Spanien|Grèce~Greece~Griechenland|Irlande~Ireland~Irland|Pologne~Poland~Polen
MEDIUM|Combien de langues officielles possède l'Organisation des Nations unies ?|How many official languages does the United Nations have?|Wie viele Amtssprachen haben die Vereinten Nationen?|6|4|5|8
MEDIUM|Quelle institution des Nations unies est consacrée notamment à l'éducation et à la culture ?|Which UN organization focuses on education and culture?|Welche UN-Organisation befasst sich unter anderem mit Bildung und Kultur?|UNESCO|FMI~IMF~IWF|OMC~WTO~WTO|OTAN~NATO~NATO
MEDIUM|Quel pays est associé au vêtement traditionnel appelé kimono ?|Which country is associated with the traditional garment called kimono?|Aus welchem Land stammt das traditionelle Kleidungsstück Kimono?|Japon~Japan~Japan|Inde~India~Indien|Norvège~Norway~Norwegen|Maroc~Morocco~Marokko
HARD|Qui a créé la langue construite appelée espéranto ?|Who created the constructed language Esperanto?|Wer entwickelte die Plansprache Esperanto?|L. L. Zamenhof|Louis Braille|Noam Chomsky|Ferdinand de Saussure
HARD|Quel nom désigne l'étude scientifique des sociétés et des relations sociales ?|What is the scientific study of society and social relationships called?|Wie heißt die wissenschaftliche Erforschung von Gesellschaften und sozialen Beziehungen?|Sociologie~Sociology~Soziologie|Géologie~Geology~Geologie|Botanique~Botany~Botanik|Astronomie~Astronomy~Astronomie
HARD|Quel terme désigne l'étude des monnaies et des médailles ?|What is the study of coins and medals called?|Wie heißt die wissenschaftliche Beschäftigung mit Münzen und Medaillen?|Numismatique~Numismatics~Numismatik|Philatélie~Philately~Philatelie|Héraldique~Heraldry~Heraldik|Paléographie~Palaeography~Paläografie
HARD|Quel terme désigne la pratique de collectionner et d'étudier les timbres-poste ?|What is the collection and study of postage stamps called?|Wie nennt man das Sammeln und Erforschen von Briefmarken?|Philatélie~Philately~Philatelie|Numismatique~Numismatics~Numismatik|Cartographie~Cartography~Kartografie|Ethnologie~Ethnology~Ethnologie
HARD|Quel nom porte l'étude des origines et de l'évolution des mots ?|What is the study of the origins and development of words called?|Wie heißt die Erforschung der Herkunft und Entwicklung von Wörtern?|Étymologie~Etymology~Etymologie|Phonétique~Phonetics~Phonetik|Syntaxe~Syntax~Syntax|Calligraphie~Calligraphy~Kalligrafie
""",
    "amazing-facts": """
EASY|Quelle forme possède chacune des six faces d'un cube ?|What shape is each of the six faces of a cube?|Welche Form hat jede der sechs Flächen eines Würfels?|Carré~Square~Quadrat|Triangle~Triangle~Dreieck|Cercle~Circle~Kreis|Pentagone~Pentagon~Fünfeck
EASY|Combien de minutes compte une journée de 24 heures ?|How many minutes are in a 24-hour day?|Wie viele Minuten hat ein Tag mit 24 Stunden?|1440|1200|1400|2400
EASY|Quel chiffre romain représente le nombre 50 ?|Which Roman numeral represents 50?|Welche römische Zahl steht für 50?|L|C|X|D
EASY|Quel métal est liquide à une température de 20 degrés Celsius ?|Which metal is liquid at 20 degrees Celsius?|Welches Metall ist bei 20 Grad Celsius flüssig?|Mercure~Mercury~Quecksilber|Fer~Iron~Eisen|Cuivre~Copper~Kupfer|Or~Gold~Gold
EASY|Combien de secondes compte une heure ?|How many seconds are in one hour?|Wie viele Sekunden hat eine Stunde?|3600|600|1800|6000
MEDIUM|Sur quelle planète la période de rotation sidérale dépasse-t-elle la période orbitale ?|On which planet does the sidereal rotation period exceed the orbital period?|Bei welchem Planeten ist die siderische Rotationsperiode länger als die Umlaufzeit?|Vénus~Venus~Venus|Mars|Jupiter|Neptune~Neptune~Neptun
MEDIUM|Quel matériau est une forme cristalline du carbone ?|Which material is a crystalline form of carbon?|Welches Material ist eine kristalline Form von Kohlenstoff?|Diamant~Diamond~Diamant|Quartz~Quartz~Quarz|Sel~Salt~Salz|Gypse~Gypsum~Gips
MEDIUM|Combien d'os contient généralement le squelette humain adulte ?|How many bones does a typical adult human skeleton have?|Wie viele Knochen hat ein typisches erwachsenes menschliches Skelett?|206|186|226|246
MEDIUM|Quelle planète possède la Grande Tache rouge ?|Which planet has the Great Red Spot?|Welcher Planet besitzt den Großen Roten Fleck?|Jupiter|Saturne~Saturn~Saturn|Uranus|Mercure~Mercury~Merkur
MEDIUM|Quelle unité correspond exactement à 1000 mètres ?|Which unit is exactly 1000 metres?|Welche Einheit entspricht genau 1000 Metern?|Kilomètre~Kilometre~Kilometer|Hectomètre~Hectometre~Hektometer|Décamètre~Decametre~Dekameter|Mile~Mile~Meile
HARD|Quel terme désigne la lumière produite par un organisme vivant ?|What is light produced by a living organism called?|Wie nennt man die Lichterzeugung durch einen lebenden Organismus?|Bioluminescence~Bioluminescence~Biolumineszenz|Réfraction~Refraction~Brechung|Diffraction~Diffraction~Beugung|Photosynthèse~Photosynthesis~Fotosynthese
HARD|Quel est le nom du point de l'orbite terrestre le plus proche du Soleil ?|What is the point of Earth's orbit closest to the Sun called?|Wie heißt der sonnennächste Punkt der Erdbahn?|Périhélie~Perihelion~Perihel|Aphélie~Aphelion~Aphel|Zénith~Zenith~Zenit|Nadir
HARD|Quel nom désigne une année contenant 366 jours ?|What is a year containing 366 days called?|Wie nennt man ein Jahr mit 366 Tagen?|Année bissextile~Leap year~Schaltjahr|Année commune~Common year~Gemeinjahr|Année lunaire~Lunar year~Mondjahr|Décennie~Decade~Jahrzehnt
HARD|Quel phénomène explique principalement la couleur bleue du ciel par temps clair ?|Which phenomenon primarily explains the blue colour of a clear sky?|Welches Phänomen erklärt hauptsächlich die blaue Farbe eines klaren Himmels?|Diffusion de Rayleigh~Rayleigh scattering~Rayleigh-Streuung|Effet Doppler~Doppler effect~Doppler-Effekt|Induction magnétique~Magnetic induction~Magnetische Induktion|Effet photoélectrique~Photoelectric effect~Photoelektrischer Effekt
HARD|Quel instrument mesure la pression atmosphérique ?|Which instrument measures atmospheric pressure?|Welches Instrument misst den Luftdruck?|Baromètre~Barometer~Barometer|Anémomètre~Anemometer~Anemometer|Hygromètre~Hygrometer~Hygrometer|Chronomètre~Chronometer~Chronometer
"""
})

def localize(value, index):
    translations = value.split("~")

    if len(translations) == 1:
        return value

    if len(translations) != 3:
        raise ValueError("Invalid translation")

    return translations[index]


total = 0

for category, data in DATA.items():
    packs = {lang: [] for lang in LANGUAGES}

    for line in data.strip().splitlines():
        difficulty, fr, en, de, answer, *wrong = line.split("|")

        if len(wrong) != 3:
            raise ValueError("Expected three distractors")

        values = [answer, *wrong]
        rng.shuffle(values)

        for i, lang in enumerate(LANGUAGES):
            correct = localize(answer, i)

            options = [
                {
                    "text": localize(value, i),
                    "isCorrect": value == answer
                }
                for value in values
            ]

            if len({o["text"] for o in options}) != 4:
                raise ValueError("Duplicate options")

            explanation = {
                "fr": f"La réponse correcte à cette question est : {correct}.",
                "en": f"The correct answer to this question is {correct}.",
                "de": f"Die richtige Antwort auf diese Frage lautet: {correct}."
            }[lang]

            packs[lang].append({
                "text": [fr, en, de][i],
                "difficulty": difficulty,
                "explanation": explanation,
                "options": options
            })

    for lang in LANGUAGES:
        path = (
            ROOT / "question-packs" / lang /
            f"{category}-curated-v1.json"
        )

        if path.exists():
            print("SKIPPED:", path)
            continue

        path.parent.mkdir(parents=True, exist_ok=True)

        pack = {
            "version": 1,
            "language": lang,
            "category": category,
            "questions": packs[lang]
        }

        path.write_text(
            json.dumps(pack, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8"
        )

        total += len(packs[lang])

        print(
            "CREATED:",
            category,
            lang,
            len(packs[lang]),
            dict(Counter(q["difficulty"] for q in packs[lang]))
        )

print("\n=== CURATED GENERATION COMPLETED ===")
print("New questions:", total)
print("OpenAI API calls: 0")
print("Database unchanged.")
