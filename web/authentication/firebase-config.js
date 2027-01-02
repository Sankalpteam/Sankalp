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

  // Sign-in is Indo Account only. The browser holds a backend session id, not a
  // Firebase user or token, so Firebase Auth is not started here.
  window.SankalpVibeFirebase = {
    app,
    auth: null,
    database: null,
    firestore: null,
    fieldValue: null,
    config: firebaseConfig,
    persistenceReady: Promise.resolve()
  };
})();

window.SankalpFirebase = window.SankalpVibeFirebase;
