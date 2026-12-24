# SCMixer · huit bandes de sortie en stéréo

## Trois moteurs sur une même machine Windows

Le même export contient quatre DJ EQ 4 neutres et quatre DJ VCF actifs à 1 kHz, Q 0,707. Les deux EQ de sortie sont présents. Les départs Cue restent muets. Le banc FMA compare l’ancien calcul scalaire et le nouveau calcul stéréo aux SynthDefs SCMixer dans scsynth. La variante générique sert aux machines sans FMA.

Les cinq programmes tournent à tour de rôle sur le même poste Windows. Une chauffe précède cinq passages en ordre tournant. Chaque passage traite les mêmes 12 secondes de bruit déterministe (graine 42), huit voies PCM 16 bits, 48 kHz, blocs de 64 échantillons, quatre sorties flottantes. Les durées médianes incluent démarrage et fichiers. Le banc utilise directement le graphe C++ sans Qt ni sondes. La console interactive reste une application Qt.

| Traitement | Fixe | CPU fixe | Mouvements | CPU mouvements |
|---|---:|---:|---:|---:|
| Ancien FMA | 1,121 s | 1,109 s | 1,121 s | 1,125 s |
| Nouveau FMA | 0,875 s | 0,875 s | 0,877 s | 0,875 s |
| scsynth | 0,984 s | 0,969 s | 1,020 s | 0,984 s |
| Ancien x64 générique | 2,873 s | 2,875 s | 2,868 s | 2,859 s |
| Nouveau x64 générique | 2,286 s | 2,281 s | 2,287 s | 2,281 s |

Pour ce graphe, le temps FMA baisse de 22,0 % à réglages fixes et de 21,8 % avec les mouvements. Les durées sont respectivement de 0,889 et 0,860 fois le temps de scsynth. La version x64 générique reste plus lente que scsynth.

## Contrôle selon le protocole précédent

Chaque ligne est un banc Windows indépendant. Le graphe complet et la variante qui retire les deux EQ de sortie sont testés des deux côtés. Les deux programmes alternent sur la même machine pour chaque ligne. Cinq passages après chauffe. Le profilage des sections est effectué à part.

| Version | Audio | Module | scsynth | Module sans EQ de sortie | scsynth sans EQ de sortie | Part des EQ de sortie dans le graphe |
|---|---:|---:|---:|---:|---:|---:|
| FMA | 12 s | 0,873 s | 1,001 s | 0,601 s | 0,614 s | 31,4 % |
| x64 générique | 20 s | 3,865 s | 1,590 s | 2,836 s | 0,951 s | 24,8 % |

## Fidélité des réglages

En FMA, ancienne et nouvelle versions ont produit les mêmes fichiers audio, octet pour octet, y compris au démarrage. En x64 générique, les fichiers à réglages mobiles diffèrent. L’erreur crête par rapport à scsynth reste la même dans les deux versions. La comparaison avec scsynth exclut la première seconde de fondu. Les écarts suivants sont exprimés en amplitude normalisée sur le Master stéréo.

| Segment | Crête FMA | RMS FMA | Crête x64 |
|---|---:|---:|---:|
| Avant mouvement (1,0–2,0 s) | 0 | 0 | 4,66e-09 |
| Balayage et sauts de fréquence et Q des VCF (2,0–5,0 s) | 0 | 0 | 2,98e-08 |
| Quatre bandes DJ EQ (5,0–7,0 s) | 2,21e-07 | 1,82e-08 | 2,2e-07 |
| Grave, médium et aigu Master (7,0–8,5 s) | 1,86e-09 | 7,51e-11 | 1,12e-08 |
| Bande paramétrique de 1 à 3 kHz (8,5–10,5 s) | 2,48e-07 | 1,28e-08 | 2,48e-07 |
| Retour au neutre (10,5–12,0 s) | 0 | 0 | 7,45e-09 |

Pic global FMA par rapport à scsynth de -132,1 dBFS, erreur RMS de -160,5 dBFS. Ces comparaisons numériques ne mesurent ni la perception à l’écoute ni les échéances du pilote ASIO.

## Mise en œuvre

Le générateur reconnaît les huit bandes paramétriques et vérifie que les deux canaux utilisent les mêmes coefficients et les mêmes rampes. La version SSE2 traite gauche et droite ensemble, en double précision, avec des historiques indépendants et un arrondi float entre les deux sections de chaque bande. Le calcul entretient les états même quand une bande est désactivée. Les autres graphes conservent leur chemin habituel. Le test supplémentaire de 2 000 appels, de 1 à 64 échantillons, change les huit bandes, le lissage et le contournement. Les 173 448 valeurs comparées au calcul scalaire en local sont identiques. Ce contrôle a permis de corriger un décalage initial du contournement en milieu de bloc.

## Sources

- [Changement SCMixer](https://github.com/timox/SCMixer/pull/215)
- [Ancienne et nouvelle versions sur une machine Windows](https://github.com/timox/SCMixer/actions/runs/51470203333)
- [Banc FMA de 12 secondes](https://github.com/timox/SCMixer/actions/runs/51470191239)
- [Banc x64 de 20 secondes](https://github.com/timox/SCMixer/actions/runs/51470194937)
- [Archive de la console Windows](https://github.com/timox/SCMixer/actions/runs/51470183219)
- [Sources du banc comparatif](https://github.com/timox/SCMixer/tree/43ade16/experiments/qt-faust/portable)
- [Sources du banc classique](https://github.com/timox/SCMixer/tree/7b651b3/experiments/qt-faust/portable)
