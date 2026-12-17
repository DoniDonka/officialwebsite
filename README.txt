before uploading:
1. copy your existing assets folder into this one (keep: assets/img/rifle.png, assets/img/favicon.png, assets/moog-city.mp3 at the same paths). the rifle and pencil images are used by the gallery and about pages.
2. in contact.html replace YOUR_WEB3FORMS_ACCESS_KEY with your web3forms key (the one you already have).
3. edit assets/data/version.json whenever you publish a new android build. your app can read the same file to check for updates.
4. the music and snow toggles are saved in the browser (localStorage). this is only for preferences, nothing sensitive.
5. the update popup shows once per visitor per version. change VERSION in assets/js/app.js to show it again after a future update.
