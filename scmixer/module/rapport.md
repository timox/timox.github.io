# SCMixer · quatre DJ VCF et égaliseurs natifs

## Graphe complet à réglages fixes

Le modèle fourni garde ses quatre platines stéréo, quatre DJ EQ 4 neutres et quatre DJ VCF actifs à 1 kHz, Q 0,707. Le Master et le Cue conservent leurs EQ. Les départs Cue restent muets. Le banc appelle directement le graphe C++ issu de la génération Windows. Il compare le module autonome sans Qt ni sondes aux SynthDefs SCMixer dans scsynth hors ligne.

| Windows | Signal | Module | scsynth | Module / scsynth | CPU module | CPU scsynth | Pic de l’écart |
|---|---:|---:|---:|---:|---:|---:|---:|
| FMA | 12 s | 1,125 s | 1,007 s | 1,12 | 1,125 s | 0,984 s | 0 |
| x64 générique | 20 s | 3,150 s | 1,048 s | 3,01 | 3,141 s | 1,016 s | 9,31e-09 |

Entrée WAV à huit voies PCM 16 bits, bruit de graine 42, 48 kHz, blocs de 64 échantillons, quatre sorties flottantes. Les durées incluent démarrage et fichiers. Médiane de cinq passages alternés après une chauffe. Chaque ligne utilise sa propre machine Windows. Un rapport inférieur à 1 indique que le module est plus rapide. Le premier essai à 11,5 incluait Qt et les sondes du module. Sur l’ancien banc sans interface le rapport était de 9,60 en FMA. Les machines diffèrent entre les générations.

## Options de compilation sur la même machine Windows

Un seul jeu de sources C++ et de paramètres en mouvement, 12 secondes de signal, ordre tournant, cinq mesures après chauffe. La référence est scsynth sur ce même poste. Les pics sont mesurés après la première seconde de fondu.

| GCC MinGW | Durée | CPU | Rapport | Pic de l’écart |
|---|---:|---:|---:|---:|
| `-O3 -march=x86-64 -ffp-contract=off` | 2,383 s | 2,375 s | 2,91 | 2,48e-07 |
| `-O3 -mfma -ffp-contract=off` | 0,881 s | 0,875 s | 1,08 | 2,48e-07 |
| `-O2 -mfma -ffp-contract=off` | 0,973 s | 0,969 s | 1,19 | 2,48e-07 |
| `-O3 -mfma -ffp-contract=fast` | 0,873 s | 0,875 s | 1,07 | 2,48e-07 |
| `scsynth` | 0,819 s | 0,812 s | 1,00 | 0 |

La console choisit la DLL FMA si le processeur accepte FMA et AVX. L’option `--generic` impose la DLL x64. La contraction automatique et les appels explicites à `fmaf` sont deux mécanismes distincts. Avec `-ffp-contract=off`, les appels explicites continuent de bénéficier de `-mfma`.

## Origine et correction

FaustCollision encode une précision étendue avec des paires de flottants. Dans le code initial, le seul EQ de sortie contenait 9 567 occurrences de `fmaf(`. Sur le banc Linux x86-64, le désassemblage de l’ancien programme montre 23 227 sites d’appel à `fmaf` avec la cible générique et 23 223 instructions FMA avec `-mfma`. Ces nombres décrivent le code compilé, pas le nombre d’opérations par échantillon. Sur 2 secondes de signal fixe avec le même compilateur et la même machine, les médianes passent de 15,99 s à 1,80 s. Les sorties sont identiques entre ces deux variantes Linux. La machine était partagée, ces durées servent au diagnostic.

SCMixer spécialise les sections BEQ et SOS reconnues. Les coefficients et la mémoire des filtres passent en double natif, les entrées et sorties restent en float. Les filtres à 0 dB conservent leur état. Le graphe de contrôle de l’EQ de sortie s’exécute une fois par bloc. Faust reste en `-single` avec `-sts` pour que les branches conservent leur historique. Le changement de précision globale de Faust n’a pas été évalué.

## Fidélité des mouvements

Avant correction, les deux versions de calcul reproduisaient un pic de 0,01209 au passage de la bande grave à −30 dB et de 0,00154 à la désactivation du point paramétrique. Le MulAdd audio recevait un gain instantané. Le générateur applique désormais la rampe de scsynth aux entrées mul et add au débit de contrôle.

| Segment | Erreur crête FMA | RMS FMA | Erreur crête x64 |
|---|---:|---:|---:|
| Avant mouvement (1,0–2,0 s) | 0 | 0 | 4,66e-09 |
| Balayage et sauts de fréquence et Q des VCF (2,0–5,0 s) | 0 | 0 | 2,98e-08 |
| Quatre bandes DJ EQ (5,0–7,0 s) | 2,21e-07 | 1,82e-08 | 2,2e-07 |
| Grave, médium et aigu Master (7,0–8,5 s) | 1,86e-09 | 7,51e-11 | 1,12e-08 |
| Bande paramétrique, de 1 à 3 kHz (8,5–10,5 s) | 2,48e-07 | 1,28e-08 | 2,48e-07 |
| Retour au neutre (10,5–12,0 s) | 0 | 0 | 7,45e-09 |

Sur la séquence FMA, le pic résiduel vaut -132,1 dBFS et l’erreur RMS stéréo vaut -160,5 dBFS. Le contrôle compare les échantillons, sans écoute subjective, périphérique ni mesure de latence ASIO. Il ne garantit pas les autres modèles ou la tenue des échéances en direct.

## Exécutions et sources

- [Traduction initiale](https://github.com/timox/SCMixer/actions/runs/51451560341)
- [Biquads seuls FMA](https://github.com/timox/SCMixer/actions/runs/51451670694)
- [Biquads seuls x64](https://github.com/timox/SCMixer/actions/runs/51451675621)
- [Version corrigée FMA](https://github.com/timox/SCMixer/actions/runs/51453224736)
- [Version corrigée x64](https://github.com/timox/SCMixer/actions/runs/51453229876)
- [Comparaison GCC](https://github.com/timox/SCMixer/actions/runs/51453362120)

[Code du banc](https://github.com/timox/SCMixer/tree/0b02164/experiments/qt-faust/portable) · [Comparaison des options](https://github.com/timox/SCMixer/tree/4d12148/experiments/qt-faust/portable) · [Intégration SCMixer](https://github.com/timox/SCMixer/pull/212)
