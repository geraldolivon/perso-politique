#!/usr/bin/env python3
"""Point d’entrée éditorial pour les textes de stances.

Les réécritures vivent dans stance_rewrites.json (et fragments rewrites_*.json).
Pour les appliquer aux programmes :

    python3 scripts/apply_stance_rewrites.py
"""

from apply_stance_rewrites import main

if __name__ == "__main__":
    main()
