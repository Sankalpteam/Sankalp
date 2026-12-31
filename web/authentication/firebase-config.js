(() => {
  const firebaseConfig = {
    apiKey: "AIzaSyCiu4J1bH0jR2_ngd1xXZhw_gAtf-BUw",
    authDomain: "sankalp-2140d.firebaseapp.com",
    projectId: "sankalp-2140d",
    storageBucket: "sankalp-2140d.firebasestorage.app",
    messagingSenderId: "189317892946",
    appId: "1:189317892946:web:afbe3478caec4ef0d6488b",
    measurementId: "G-W23E2LG3Q1"
  };

  if (!window.firebase) {
    console.error('Sankalp Firebase SDK is not loaded.');
    return;
  }

  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  // The new project has no Realtime Database, so asking for it throws when no databaseURL
  // is configured. Chat history lives in Firestore; this stays optional.
  let database = null;
  try {
    database = firebase.database ? firebase.database() : null;
  } catch (error) {
    console.warn('Sankalp Realtime Database is not configured:', error);
  }
  // The app's CloudChatRepository writes the conversation to Firestore, so
  // the web has to reach the same place. Without this the chat had nowhere
  // to save and every write failed quietly.
  const firestore = firebase.firestore ? firebase.firestore() : null;

  // Start LOCAL persistence immediately and expose its promise so the app can
  // attach the auth-state listener only after Firebase finishes configuring it.
  const persistenceReady = auth?.setPersistence && firebase.auth?.Auth?.Persistence?.LOCAL
    ? auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(error => {
        console.warn('Sankalp Firebase local persistence setup failed:', error);
      })
    : Promise.resolve();

  window.SankalpVibeFirebase = {
    app,
    auth,
    database,
    firestore,
    fieldValue: firebase.firestore ? firebase.firestore.FieldValue : null,
    config: firebaseConfig,
    persistenceReady
  };
})();

// Sankalp is the name now. The old name is kept as an alias so a page still loading a
// cached script of the previous version keeps working while the callers move across.
window.SankalpFirebase = window.SankalpVibeFirebase;
