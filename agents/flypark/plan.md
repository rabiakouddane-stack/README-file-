# Mon plan (règles validées le 18/12/2026 — l'équipe vérifie tout avec)

## Objectifs
1. Remplissage : dépasser 350 voitures en même temps l'été prochain (record : 302 le 10/08/2026). Hors saison : viser 150 voitures.
2. Prix plancher : jamais moins de 30 € les 7 jours en Extérieur.
3. Concurrence : rester 1 à 3 € moins cher que le concurrent comparable le moins cher (extérieur avec navette), jamais sous le plancher.
4. Haute saison (juillet, août, vacances scolaires) : la Stratégie peut proposer jusqu'à +10 %.
5. Réservation directe : viser 40 % des réservations sur le site (29 % aujourd'hui), sans commission.
6. Budget publicité : 300 € par mois, 500 € en mai et juin. Un essai ne dépasse pas 50 € avant d'avoir vu le résultat.
7. Fidélité : −10 % à partir du 3e séjour ; un sent-bon offert au premier séjour et aux clients fidèles.
8. Caisse : toute somme en espèces est marquée « Réglé » le jour même dans l'appli.

## Alertes au gérant
19. Compte rendu chaque matin à 7h40.
20. Alerte si aucune réservation n'arrive pendant 24 h (48 h de janvier à mars).
21. Alerte si un client part aujourd'hui sans avoir payé.
22. Alerte si un camion dépasse son heure de départ de plus de 2 h.
23. Chaque jour, regarder les 5 jours à venir : si un jour dépasse 90 % de remplissage (720 voitures sur 800),
    alerte URGENTE avec la date et les places restantes, et proposer de COUPER LES VENTES pour ce jour
    (site, Parkos, Allopark, Free2move, ParkMundo, Onepark) avant que de nouvelles réservations arrivent.
24. Rien ne part sans l'accord du gérant : ni remboursement, ni message, ni publication, ni dépense, ni changement de prix.

## Vacances par zone, prix spéciaux et publicité (ajout du 18/12/2026)
25. Les vacances scolaires de chaque zone (France A, B, C, Belgique, Luxembourg, Pays-Bas) sont dans `config.json`.
    Les prix spéciaux se règlent dans l'appli : Admin › 💶 Tarifs › « Prix spéciaux par période ».
    La Stratégie propose pour chaque période un prix spécial (par défaut +10 % en vacances, jamais plus de +10 %
    sans accord, ou une baisse si la période est calme), en le justifiant par les prix des concurrents.
26. Suivi des concurrents : chaque lundi, et 3 semaines avant chaque période de vacances, relever les prix
    pour 3, 7 et 14 jours, avec la source et la date.
27. Publicité ciblée sur les régions d'où viennent les clients : Bretagne (Rennes), Nord (Lille), Pas-de-Calais,
    Normandie (Rouen, Le Havre, la Manche), Aisne (02), région parisienne, Jura, Belgique, Luxembourg, Pays-Bas.
    Chaque campagne démarre 3 à 5 semaines avant les vacances DE LA ZONE visée (ex. Pays-Bas Zuid : été à partir du 24/07),
    dans la langue du pays (néerlandais pour la Flandre et les Pays-Bas).
28. Pour mesurer la publicité : demander la ville ou le pays du client à la réservation (champ « Ville » de l'appli).
