# Configuration Firebase — Ferrari Lounge 229

## 1. Créer le projet

Dans la [console Firebase](https://console.firebase.google.com/), crée un projet et ajoute une application Web. Active ensuite :

- **Authentication** avec le fournisseur E-mail/Mot de passe ;
- **Authentication** avec le fournisseur Google ;
- **Cloud Firestore** en mode production ;

Copie les valeurs de configuration de l’application Web dans un fichier `.env.local` à la racine du projet. Le fichier `.env.example` donne les noms attendus. Ne publie jamais de clé privée ou de compte de service dans l’application web.
Après avoir créé ou modifié `.env.local`, redémarre le serveur Vite.

## 2. Déployer les règles

Publie `firestore.rules` dans les règles de Cloud Firestore. Le dépôt ne configure pas Firebase Storage : les images peuvent être des URL publiques ou de petites images encodées en base64 dans les documents Firestore. Pour respecter la limite de 1 Mio par document, le formulaire admin limite chaque fichier local à 180 Ko. Pour les photos plus lourdes, utilisez une URL d’hébergement externe.

Dans **Authentication → Settings → Authorized domains**, ajoute le domaine de préproduction ou de production du site. L’authentification Google par fenêtre popup doit aussi être activée dans **Authentication → Sign-in method**.

## 3. Créer le premier administrateur

1. Crée le compte de direction dans **Authentication → Users** et copie son UID.
2. Dans Firestore, crée la collection `admins` avec un document dont l’identifiant est cet UID.
3. Ajoute les champs `role` (texte `admin`) et `displayName` (nom visible dans le tableau de bord).
4. Connecte-toi au site avec l’adresse et le mot de passe créés.

La création publique de comptes administrateurs est désactivée. Seul un utilisateur dont le document `admins/{uid}` porte le rôle `admin` peut ouvrir le tableau de bord et modifier les données.

## 4. Données

Les collections utilisées incluent `menuItems`, `tableThemes`, `vehicles`, `apartments`, `services`, `automotiveServices`, `events`, `gallery`, `reviews`, `establishment`, `dailySpecial`, `reservations`, `orders`, `rentalRequests`, `apartmentRequests`, `assistanceRequests` et `messages`. Les demandes publiques ne sont affichées comme transmises qu’après confirmation de l’écriture Firestore. Les réservations et demandes restent à valider par l’établissement.

La page `/compte` permet une création de compte et une connexion avec Google ou par e-mail/mot de passe. La validation d’une commande exige une session Firebase et enregistre l’identifiant ainsi que l’adresse e-mail du compte sur la commande. Le profil `customers/{uid}` n’est enregistré que si le client accepte de rejoindre le programme fidélité. Les profils inscrits sont consultables dans **Administration → Clients fidélité**; les règles Firestore réservent cette liste aux administrateurs et chaque client ne peut consulter que son propre profil. Publie les règles mises à jour pour activer ces protections et autoriser les commandes authentifiées.

En l’absence de variables Firebase, l’application conserve le mode local du navigateur.
