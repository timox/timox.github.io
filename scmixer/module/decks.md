# SCMixer · comparaison des optimisations par étape

Le modèle Mixxx garde quatre platines stéréo, quatre DJ EQ 4 initialement neutres, quatre DJ VCF actifs à 1 kHz avec Q 0,707, et les égaliseurs de Master et Cue. Les départs Cue restent muets. Chaque étape ajoute une modification à la précédente.

1. Le DJ EQ partage les filtres qui reçoivent exactement les mêmes entrées et les mêmes commandes. Chaque platine de cet export passe de 14 à 8 biquads, en gardant les historiques gauche et droit indépendants.
2. Le compilateur connaît l’ordre des opérations et les types de traitement. Jusqu’à 32 couloirs et 128 opérations, il peut spécialiser le routage, éviter les copies de pré-mix et les calculs de clé sans destinataire et simplifier les envois à gain stable. Les gains et commandes de la maquette restent réglables.
3. La DLL AVX2 utilise des vecteurs de huit échantillons successifs pour les entrées et le mélange des inserts à gain stable. Les filtres récursifs gardent leur historique en double précision. Le traitement ne regroupe pas les quatre platines dans une seule instruction.

## Résultat principal

Avec les commandes en mouvement, le module FMA spécialisé prend 22,2 % de temps en moins que scsynth. La variante AVX2 prend 22,8 % de temps en moins que scsynth et 10,9 % de moins que le module de départ. Le DJ EQ explique la majeure partie de cette dernière baisse. L’écart de 0,9 % entre FMA et AVX2 est modeste et leurs médianes CPU sont identiques en mouvement. Le lancement normal garde donc FMA si possible. L’option `--avx2` exige FMA et AVX2. L’option `--generic` impose x64. La version générique reste plus lente que scsynth.

Pour chaque cible, les sorties des trois optimisations comparées à leur point de départ sont identiques octet pour octet sur tous les passages. Cela inclut la première seconde. Le ZIP du build 26 a réussi les trois tests de lancement. Les 14 en-têtes du graphe et des DSP ont été comparés au banc 24 et sont identiques.

## Méthode

Windows x64, GCC MinGW, C++17, `-O3 -ffp-contract=off`. Le premier banc utilise `-mfma`, puis ajoute `-mavx2 -mprefer-vector-width=256` à la dernière étape. Le second utilise `-march=x86-64`. Chaque banc exécute toutes ses variantes et scsynth sur la même machine. Le matériel diffère entre bancs. Un passage de chauffe est suivi de cinq passages en ordre tournant. Les médianes de temps écoulé et de temps CPU incluent les fichiers et le démarrage.

L’entrée WAV contient huit voies de bruit déterministe (graine 42), PCM 16 bits, à 48 kHz. Blocs de 64 échantillons, quatre sorties flottantes. Les programmes de mesure appellent directement le moteur sans interface Qt ni sondes. La console interactive conserve son interface. Le test hors ligne ne couvre ni l’écoute subjective ni les délais du pilote ou les décrochages en direct.

## FMA et AVX2 · 12 secondes

| Version | Fixe | CPU fixe | Mouvements | CPU mouvements | Gain sur l’étape précédente en mouvement |
|---|---:|---:|---:|---:|---:|
| scsynth | 0,976 s | 0,953 s | 1,011 s | 0,984 s | — |
| Module précédent | 0,872 s | 0,859 s | 0,875 s | 0,875 s | — |
| 1. DJ EQ | 0,795 s | 0,797 s | 0,802 s | 0,797 s | 8,4 % |
| 2. Graphe spécialisé | 0,783 s | 0,781 s | 0,787 s | 0,781 s | 1,8 % |
| 3. AVX2 | 0,778 s | 0,766 s | 0,780 s | 0,781 s | 0,9 % |

Une valeur négative indique un ralentissement.

## x64 générique · 20 secondes

| Version | Fixe | CPU fixe | Mouvements | CPU mouvements | Gain sur l’étape précédente en mouvement |
|---|---:|---:|---:|---:|---:|
| scsynth | 1,253 s | 1,234 s | 1,269 s | 1,250 s | — |
| Module précédent | 2,595 s | 2,594 s | 2,588 s | 2,578 s | — |
| 1. DJ EQ | 2,433 s | 2,438 s | 2,431 s | 2,422 s | 6,0 % |
| 2. Graphe spécialisé | 2,400 s | 2,406 s | 2,393 s | 2,391 s | 1,6 % |

Une valeur négative indique un ralentissement.

## Fidélité des mouvements

Les tests commandent les quatre fréquences et résonances, puis les quatre gains du DJ EQ, le grave, le médium et l’aigu du Master et une bande paramétrique de 1 à 3 kHz. La comparaison numérique à scsynth exclut la première seconde de fondu. Le contrôle par rapport au module précédent inclut le démarrage, toutes les voies et tous les passages.

| Banc et étape | Pic fixe vs scsynth | Pic en mouvement | RMS en mouvement | Fichier identique au module précédent en mouvement |
|---|---:|---:|---:|---|
| 1. DJ EQ FMA | 0 | -132,1 dBFS | -160,5 dBFS | oui |
| 2. Graphe spécialisé FMA | 0 | -132,1 dBFS | -160,5 dBFS | oui |
| 3. AVX2 | 0 | -132,1 dBFS | -160,5 dBFS | oui |
| 1. DJ EQ x64 | 9,31e-09 | -132,1 dBFS | -162,8 dBFS | oui |
| 2. Graphe spécialisé x64 | 9,31e-09 | -132,1 dBFS | -162,8 dBFS | oui |

### Écarts crête en amplitude normalisée sur le banc de 12 secondes

| Segment | DJ EQ | Graphe | AVX2 |
|---|---:|---:|---:|
| Avant mouvement (1,0–2,0 s) | 0 | 0 | 0 |
| Balayage et sauts des VCF (2,0–5,0 s) | 0 | 0 | 0 |
| DJ EQ (5,0–7,0 s) | 2,21e-07 | 2,21e-07 | 2,21e-07 |
| Master (7,0–8,5 s) | 1,86e-09 | 1,86e-09 | 1,86e-09 |
| Bande paramétrique (8,5–10,5 s) | 2,48e-07 | 2,48e-07 | 2,48e-07 |
| Retour au neutre (10,5–12,0 s) | 0 | 0 | 0 |

## Contrôles complémentaires

Sous Linux, les DJ EQ ont reçu des changements de gain aléatoires de −30 à +6 dB, des activations et des désactivations, des variations de lissage et une remise à zéro. Les 169 974 valeurs comparées au calcul initial étaient identiques sur chacune des trois cibles. Le test de routage a parcouru des appels de 1 à 64 trames, avec envois, sourdines, contournements et entrées non finies. Les 208 000 valeurs produites sont identiques entre l’ancien moteur FMA, le graphe spécialisé et AVX2.

Les 51 tests statiques de l’interface et les tests dédiés de routage et de biquads ont réussi. La suite moteur locale sur Linux compte 516 succès, 16 échecs, 2 annulations et 5 tests ignorés. Plusieurs tests requièrent les exécutables Windows de SuperCollider ou reg.exe. Les contrôles Windows dédiés au module sont séparés de cette suite.

## Sources

- [Modifications dans SCMixer](https://github.com/timox/SCMixer/pull/216)
- [Banc de 12 secondes](https://github.com/timox/SCMixer/actions/runs/51475610846)
- [Banc de 20 secondes](https://github.com/timox/SCMixer/actions/runs/51475615334)
- [Code du banc](https://github.com/timox/SCMixer/tree/b389687/experiments/qt-faust/portable)
- [Compilation de la console](https://github.com/timox/SCMixer/actions/runs/51475813543)
