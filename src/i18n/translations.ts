export type LanguageCode = 'en' | 'fr' | 'pt' | 'es' | 'it' | 'ja';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  locale: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', locale: 'en-US' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', locale: 'fr-FR' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', locale: 'pt-BR' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', locale: 'es-ES' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', locale: 'it-IT' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', locale: 'ja-JP' },
];

export interface TranslationBundle {
  languageLabel: string;
  suiteTagline: string;
  nav: {
    home: string;
    ai: string;
    planner: string;
    meals: string;
    workout: string;
    body: string;
    habits: string;
  };
  auth: {
    signInGoogle: string;
    signingIn: string;
    signOut: string;
    signInPromptSidebar: string;
    checkingSession: string;
    dismiss: string;
    useDemo: string;
    offlineSignInHint: string;
    demoModeTitle: string;
    demoModeBadge: string;
    demoModeDesc: string;
    exitDemo: string;
  };
  aria: {
    closeNav: string;
    openNav: string;
    closeDialog: string;
    openCalendar: string;
  };
  alerts: {
    enableAlerts: string;
    notificationsActiveTitle: string;
    notificationsActiveBody: string;
    offlineBanner: string;
  };
  pwa: {
    addToHomeScreen: string;
    installApp: string;
    installTitle: string;
    installSubtitle: string;
    androidTab: string;
    iosTab: string;
    installNowAndroid: string;
    androidHintPrompt: string;
    androidStep1: string;
    androidStep2: string;
    androidStep3: string;
    iosStep1: string;
    iosStep2: string;
    gotIt: string;
  };
  contact: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    openEmailApp: string;
    copyEmail: string;
    copied: string;
    close: string;
  };
  signIn: {
    heroTitle: string;
    heroDescription: string;
    footerNote: string;
    includedTitle: string;
    includedSubtitle: string;
    modules: {
      ai: string;
      planner: string;
      meals: string;
      workout: string;
      body: string;
      habits: string;
    };
  };
  home: {
    welcomePrefix: string;
    overviewTitle: string;
    overviewSubtitle: string;
    cloudSyncActive: string;
    dailyMomentum: string;
    capacityHeading: (pct: number) => string;
    momentumDesc: string;
    studyFocus: string;
    habitsDone: string;
    plannedKcal: string;
    dailyPace: string;
    askMaloxieAi: string;
    openStudyPlanner: string;
    dailyNutrition: string;
    bodyProgress: string;
    habitsTraining: string;
    goalLabel: string;
    openTasksSuffix: string;
    targetLabel: string;
    checkInsLogged: string;
    workoutsLabel: string;
    topStreakSuffix: string;
    noBlocksToday: string;
    openAction: string;
    prioritySuffix: string;
    modules: {
      ai: { kicker: string; desc: string; metricLabel: string; metricValue: string };
      planner: { kicker: string; desc: string; metricLabel: string };
      meals: { kicker: string; desc: string; metricLabel: string };
      workout: { kicker: string; desc: string; metricLabel: string; emptyValue: string };
      body: { kicker: string; desc: string; metricLabel: string; emptyValue: string };
      habits: { kicker: string; desc: string; metricLabel: string };
    };
  };
  guide: {
    buttonLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    skip: string;
    back: string;
    next: string;
    getStarted: string;
    openExample: string;
    examplesHeading: string;
    examplesSubheading: string;
    dismissExamples: string;
    steps: {
      study: { title: string; desc: string; tip: string; blockTitle: string; taskTitle: string; action: string };
      meals: { title: string; desc: string; tip: string; recipeTitle: string; macroLabel: string; action: string };
      fitness: { title: string; desc: string; tip: string; exerciseTitle: string; prLabel: string; trendLabel: string; action: string };
      habitsAi: { title: string; desc: string; tip: string; habitTitle: string; aiPrompt: string; aiReply: string; action: string };
    };
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    languageLabel: 'Language',
    suiteTagline: 'Unified Suite · One Sign-In',
    nav: {
      home: 'Home',
      ai: 'Maloxie AI',
      planner: 'Study Planner',
      meals: 'Meal Planner',
      workout: 'Workout Log',
      body: 'Body Progress',
      habits: 'Habit Tracker',
    },
    auth: {
      signInGoogle: 'Sign in with Google',
      signingIn: 'Signing in...',
      signOut: 'Sign out',
      signInPromptSidebar: 'Sign in once with Google to sync all five tools across devices.',
      checkingSession: 'Checking your session...',
      dismiss: 'Dismiss',
      useDemo: 'Use demo',
      offlineSignInHint:
        "You're offline — reconnect to sign in with Google, or tap Use demo to use Maloxie Forge offline.",
      demoModeTitle: 'Demo Mode',
      demoModeBadge: 'Demo · Local Only',
      demoModeDesc: 'Exploring sample data locally. Sign in with Google to save and sync your own workspace.',
      exitDemo: 'Exit demo',
    },
    aria: {
      closeNav: 'Close navigation',
      openNav: 'Open navigation',
      closeDialog: 'Close dialog',
      openCalendar: 'Open calendar schedule',
    },
    alerts: {
      enableAlerts: 'Enable Alerts',
      notificationsActiveTitle: 'Notifications Active',
      notificationsActiveBody: 'Timers and scheduled habit reminders will alert you automatically.',
      offlineBanner: 'Offline Mode — Cached data active',
    },
    pwa: {
      addToHomeScreen: 'Add to Home Screen',
      installApp: 'Install App',
      installTitle: 'Install Maloxie Forge',
      installSubtitle: 'Launch fullscreen with offline caching on Android, iPhone, or iPad.',
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Install on Android',
      androidHintPrompt: 'Tap above for instant install, or follow the browser steps below:',
      androidStep1: 'Open the browser menu (⋮) in the top-right corner of Chrome or Edge.',
      androidStep2: 'Tap Install app or Add to Home screen.',
      androidStep3: 'Confirm by tapping Install to add Maloxie Forge to your launcher.',
      iosStep1: "Tap the Share button in Safari's toolbar.",
      iosStep2: 'Scroll down, tap Add to Home Screen, and confirm Add.',
      gotIt: 'Got it',
    },
    contact: {
      buttonLabel: 'Contact Support',
      title: 'Need Help?',
      subtitle: 'If you run into any problems, bugs, or questions, email us anytime.',
      emailLabel: 'Support Email',
      openEmailApp: 'Email Support',
      copyEmail: 'Copy Email',
      copied: 'Copied',
      close: 'Close',
    },
    signIn: {
      heroTitle: 'Sign in to open your unified workspace.',
      heroDescription:
        'Study planning, meal prep, strength logging, body measurements, daily habits, and Maloxie AI live under one Google sign-in with real-time cloud sync and offline caching.',
      footerNote: 'Private per-account workspace · Synced across desktop, iPad, and mobile',
      includedTitle: 'Included in your workspace',
      includedSubtitle: 'Six connected tools unlocked immediately after signing in.',
      modules: {
        ai: 'Built-in intelligence reading your live logs across all five tools.',
        planner: 'Time-blocked schedules, Pomodoro focus timer, and weighted grades.',
        meals: 'Multi-week meal calendar, macro targets, recipes, and grocery scaling.',
        workout: 'Set-by-set overload tracking, rest timer alerts, and auto PRs.',
        body: 'Weight trajectories, 8-site tape logs, clothing fit, and milestones.',
        habits: '7-day consistency grid, streak freezes, and timed habit reminders.',
      },
    },
    home: {
      welcomePrefix: 'Welcome back',
      overviewTitle: 'Maloxie Forge Overview',
      overviewSubtitle:
        'Study, nutrition, strength, body composition, and daily rituals synced in one glass workspace.',
      cloudSyncActive: 'Cloud Sync Active',
      dailyMomentum: 'Daily Workspace Momentum',
      capacityHeading: (pct) => `Your workspace is at ${pct}% capacity today.`,
      momentumDesc:
        'Combined progress across your daily study goal, habit check-ins, and planned macro intake.',
      studyFocus: 'Study Focus',
      habitsDone: 'Habits Done',
      plannedKcal: 'Planned kcal',
      dailyPace: 'Daily Pace',
      askMaloxieAi: 'Ask Maloxie AI',
      openStudyPlanner: 'Open Study Planner',
      dailyNutrition: 'Daily Nutrition',
      bodyProgress: 'Body Progress',
      habitsTraining: 'Habits & Training',
      goalLabel: 'Goal',
      openTasksSuffix: 'open tasks',
      targetLabel: 'Target',
      checkInsLogged: 'check-ins logged',
      workoutsLabel: 'workouts',
      topStreakSuffix: 'top streak',
      noBlocksToday: 'No scheduled study blocks yet for today.',
      openAction: 'Open',
      prioritySuffix: 'priority',
      modules: {
        ai: {
          kicker: 'Built-In Data Intelligence',
          desc: 'One unified assistant reading your live study blocks, macro deficits, PRs, body trends, and habit streaks.',
          metricLabel: 'Coverage · Engine',
          metricValue: 'All 5 Modules · Built-in',
        },
        planner: {
          kicker: 'Academic Studio',
          desc: 'Time-blocked daily schedules, Pomodoro focus sessions, weighted grade ledger, exams, and printable sheets.',
          metricLabel: 'Today focus · open tasks',
        },
        meals: {
          kicker: 'Culinary & Macro Kitchen',
          desc: 'Multi-week meal calendar, curated recipe library, household-scaled grocery list, macro targets, and prep workflow.',
          metricLabel: 'Planned today · target',
        },
        workout: {
          kicker: 'Strength & Overload',
          desc: 'Progressive overload set logger, live rest timer, auto-detected PRs & e1RM, deload toggles, and split templates.',
          metricLabel: 'Latest session',
          emptyValue: 'Ready to log first session',
        },
        body: {
          kicker: 'Measurements & Transformation',
          desc: 'Weight & body-fat trend charts, 8-site tape logs, progress photo comparison, clothing fit, and non-scale wins.',
          metricLabel: 'Latest weigh-in',
          emptyValue: 'No weigh-ins yet',
        },
        habits: {
          kicker: 'Daily Rituals & Streaks',
          desc: '7-day consistency grid, streak freeze tokens, custom notes & tags, local reminders, and daily streak tracking.',
          metricLabel: 'Completed today',
        },
      },
    },
    guide: {
      buttonLabel: 'Quick Guide',
      modalTitle: 'Welcome to Maloxie Forge',
      modalSubtitle: 'Visual examples showing how to get the most from your workspace.',
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      getStarted: 'Start using Maloxie',
      openExample: 'Try it now',
      examplesHeading: 'Quick examples to get started',
      examplesSubheading: 'Click any preview card to jump straight into that tool.',
      dismissExamples: 'Hide examples',
      steps: {
        study: {
          title: 'Time-block your day & focus with Pomodoro',
          desc: 'Add classes or study blocks on the timeline, start the built-in 25-minute timer, and check off priority tasks.',
          tip: 'Example: Schedule one deep-work block before noon to hit your daily study goal faster.',
          blockTitle: 'Algorithms Review',
          taskTitle: 'Finish problem set #4',
          action: 'Open Study Planner',
        },
        meals: {
          title: 'Plan meals, macros & scaled groceries',
          desc: 'Pick recipes onto your weekly calendar to automatically calculate calories, protein, and a scaled shopping list.',
          tip: 'Example: Assign dinner recipes for the week once, then check off pantry items you already own.',
          recipeTitle: 'Seared Salmon Bowl',
          macroLabel: '620 kcal · 44g protein',
          action: 'Open Meal Planner',
        },
        fitness: {
          title: 'Log strength sets & visualize body trends',
          desc: 'Enter weight and reps set by set to auto-detect PRs, use the rest timer, and watch your weight trend smooth out.',
          tip: 'Example: Check off each working set to automatically calculate estimated 1RM and volume.',
          exerciseTitle: 'Barbell Bench Press',
          prLabel: '80 kg × 8 · New PR',
          trendLabel: '76.4 → 74.8 kg trend',
          action: 'Open Workout Log',
        },
        habitsAi: {
          title: 'Keep daily streaks & ask Maloxie AI',
          desc: 'Toggle habits in the 7-day grid with optional reminders and streak freezes, then ask Maloxie AI across all 5 tools.',
          tip: 'Example: Set a morning reminder on your key habit so Maloxie nudges you right on time.',
          habitTitle: 'Hydrate 2.5L daily',
          aiPrompt: 'What should I focus on today?',
          aiReply: 'Complete 2 study blocks and log dinner to hit 85% momentum.',
          action: 'Ask Maloxie AI',
        },
      },
    },
  },
  fr: {
    languageLabel: 'Langue',
    suiteTagline: 'Suite Unifiée · Une Connexion',
    nav: {
      home: 'Accueil',
      ai: 'Maloxie AI',
      planner: 'Études',
      meals: 'Repas',
      workout: 'Entraînement',
      body: 'Progrès Corps',
      habits: 'Habitudes',
    },
    auth: {
      signInGoogle: 'Se connecter avec Google',
      signingIn: 'Connexion...',
      signOut: 'Se déconnecter',
      signInPromptSidebar: 'Connectez-vous une fois avec Google pour synchroniser vos cinq outils.',
      checkingSession: 'Vérification de la session...',
      dismiss: 'Fermer',
      useDemo: 'Essayer la démo',
      offlineSignInHint:
        'Vous êtes hors ligne — reconnectez-vous pour Google, ou utilisez la démo hors ligne.',
      demoModeTitle: 'Mode démo',
      demoModeBadge: 'Démo · Local',
      demoModeDesc: 'Données d’exemple en local. Connectez-vous avec Google pour enregistrer et synchroniser.',
      exitDemo: 'Quitter la démo',
    },
    aria: {
      closeNav: 'Fermer le menu',
      openNav: 'Ouvrir le menu',
      closeDialog: 'Fermer la fenêtre',
      openCalendar: 'Ouvrir le calendrier',
    },
    alerts: {
      enableAlerts: 'Activer les alertes',
      notificationsActiveTitle: 'Notifications actives',
      notificationsActiveBody: 'Les minuteurs et rappels d’habitudes vous alerteront automatiquement.',
      offlineBanner: 'Mode hors ligne — Données en cache actives',
    },
    pwa: {
      addToHomeScreen: "Ajouter à l'écran d'accueil",
      installApp: "Installer l'application",
      installTitle: 'Installer Maloxie Forge',
      installSubtitle: "Lancez en plein écran avec cache hors ligne sur Android, iPhone ou iPad.",
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Installer sur Android',
      androidHintPrompt: 'Appuyez ci-dessus pour installer, ou suivez les étapes du navigateur :',
      androidStep1: 'Ouvrez le menu du navigateur (⋮) en haut à droite dans Chrome ou Edge.',
      androidStep2: "Appuyez sur Installer l'application ou Ajouter à l'écran d'accueil.",
      androidStep3: 'Confirmez avec Installer pour ajouter Maloxie Forge à votre écran.',
      iosStep1: 'Appuyez sur le bouton Partager dans la barre Safari.',
      iosStep2: "Faites défiler, appuyez sur Sur l'écran d'accueil, puis sur Ajouter.",
      gotIt: 'Compris',
    },
    contact: {
      buttonLabel: 'Contacter le support',
      title: "Besoin d'aide ?",
      subtitle: 'En cas de problème, de bug ou de question, écrivez-nous à tout moment.',
      emailLabel: 'E-mail de support',
      openEmailApp: 'Envoyer un e-mail',
      copyEmail: "Copier l'e-mail",
      copied: 'Copié',
      close: 'Fermer',
    },
    signIn: {
      heroTitle: 'Connectez-vous pour ouvrir votre espace unifié.',
      heroDescription:
        'Études, repas, musculation, mensurations, habitudes et Maloxie AI réunis sous une seule connexion Google avec synchronisation en temps réel et mode hors ligne.',
      footerNote: 'Espace privé par compte · Synchronisé sur ordinateur, iPad et mobile',
      includedTitle: 'Inclus dans votre espace',
      includedSubtitle: 'Six outils connectés débloqués immédiatement après la connexion.',
      modules: {
        ai: 'Intelligence intégrée analysant vos données en direct sur les cinq outils.',
        planner: 'Plannings par blocs, minuteur Pomodoro et moyennes pondérées.',
        meals: 'Calendrier de repas, macros, recettes et liste de courses ajustée.',
        workout: 'Suivi de charge série par série, minuteur de repos et records auto.',
        body: 'Courbes de poids, mensurations sur 8 zones, coupes et objectifs.',
        habits: 'Grille sur 7 jours, gels de série et rappels programmés.',
      },
    },
    home: {
      welcomePrefix: 'Bon retour',
      overviewTitle: 'Aperçu Maloxie Forge',
      overviewSubtitle:
        'Études, nutrition, force, corps et rituels quotidiens synchronisés dans un espace unique.',
      cloudSyncActive: 'Sync cloud active',
      dailyMomentum: 'Élan quotidien',
      capacityHeading: (pct) => `Votre espace est à ${pct}% de sa capacité aujourd'hui.`,
      momentumDesc:
        'Progression combinée entre objectif d’étude, habitudes et apport calorique prévu.',
      studyFocus: 'Étude',
      habitsDone: 'Habitudes',
      plannedKcal: 'kcal prévues',
      dailyPace: 'Rythme du jour',
      askMaloxieAi: 'Demander à Maloxie AI',
      openStudyPlanner: 'Ouvrir Études',
      dailyNutrition: 'Nutrition du jour',
      bodyProgress: 'Progrès Corps',
      habitsTraining: 'Habitudes & Sport',
      goalLabel: 'Objectif',
      openTasksSuffix: 'tâches ouvertes',
      targetLabel: 'Cible',
      checkInsLogged: 'pesées enregistrées',
      workoutsLabel: 'séances',
      topStreakSuffix: 'meilleure série',
      noBlocksToday: 'Aucun bloc d’étude prévu pour aujourd’hui.',
      openAction: 'Ouvrir',
      prioritySuffix: 'priorité',
      modules: {
        ai: {
          kicker: 'Intelligence intégrée',
          desc: 'Un assistant unique qui lit vos blocs d’étude, macros, records, tendances et séries.',
          metricLabel: 'Couverture · Moteur',
          metricValue: '5 modules · Intégré',
        },
        planner: {
          kicker: 'Studio académique',
          desc: 'Plannings par blocs, sessions Pomodoro, notes pondérées, examens et fiches imprimables.',
          metricLabel: 'Focus du jour · tâches',
        },
        meals: {
          kicker: 'Cuisine & Macros',
          desc: 'Calendrier multi-semaines, bibliothèque de recettes, courses adaptées et préparation.',
          metricLabel: 'Prévu · cible',
        },
        workout: {
          kicker: 'Force & Surcharge',
          desc: 'Journal de séries progressif, minuteur de repos, records détectés et modèles.',
          metricLabel: 'Dernière séance',
          emptyValue: 'Prêt pour la première séance',
        },
        body: {
          kicker: 'Mesures & Transformation',
          desc: 'Tendances poids/graisse, mensurations 8 zones, photos comparatives et victoires.',
          metricLabel: 'Dernière pesée',
          emptyValue: 'Aucune pesée',
        },
        habits: {
          kicker: 'Rituels & Séries',
          desc: 'Grille de constance 7 jours, gels de série, notes, étiquettes et rappels locaux.',
          metricLabel: 'Terminées aujourd’hui',
        },
      },
    },
    guide: {
      buttonLabel: 'Guide rapide',
      modalTitle: 'Bienvenue sur Maloxie Forge',
      modalSubtitle: 'Exemples visuels pour prendre en main votre espace.',
      skip: 'Passer',
      back: 'Retour',
      next: 'Suivant',
      getStarted: 'Commencer',
      openExample: 'Essayer',
      examplesHeading: 'Exemples rapides pour démarrer',
      examplesSubheading: 'Cliquez sur un aperçu pour ouvrir directement l’outil.',
      dismissExamples: 'Masquer',
      steps: {
        study: {
          title: 'Planifiez vos blocs & sessions Pomodoro',
          desc: 'Ajoutez vos créneaux d’étude, lancez le minuteur 25 min et cochez vos tâches prioritaires.',
          tip: 'Exemple : placez un bloc de travail profond le matin pour avancer plus vite.',
          blockTitle: 'Révision d’algorithmes',
          taskTitle: 'Terminer la série d’exercices',
          action: 'Ouvrir Études',
        },
        meals: {
          title: 'Organisez vos repas, macros & courses',
          desc: 'Glissez des recettes dans votre calendrier pour calculer calories, protéines et liste de courses.',
          tip: 'Exemple : planifiez la semaine une fois puis cochez ce que vous avez déjà.',
          recipeTitle: 'Bol de saumon grillé',
          macroLabel: '620 kcal · 44g protéines',
          action: 'Ouvrir Repas',
        },
        fitness: {
          title: 'Suivez vos séries & courbes corporelles',
          desc: 'Saisissez poids et répétitions pour détecter vos records et suivre votre évolution.',
          tip: 'Exemple : cochez chaque série pour calculer automatiquement le 1RM estimé.',
          exerciseTitle: 'Développé couché',
          prLabel: '80 kg × 8 · Record',
          trendLabel: 'Tendance 76,4 → 74,8 kg',
          action: 'Ouvrir Entraînement',
        },
        habitsAi: {
          title: 'Gardez vos séries & demandez à Maloxie AI',
          desc: 'Cochez vos habitudes sur 7 jours avec rappels, puis interrogez Maloxie AI sur vos 5 outils.',
          tip: 'Exemple : ajoutez un rappel matinal pour ne jamais casser votre série.',
          habitTitle: 'Boire 2,5 L d’eau',
          aiPrompt: 'Sur quoi me concentrer aujourd’hui ?',
          aiReply: 'Terminez 2 blocs d’étude et validez le dîner pour atteindre 85%.',
          action: 'Demander à Maloxie AI',
        },
      },
    },
  },
  pt: {
    languageLabel: 'Idioma',
    suiteTagline: 'Suíte Unificada · Um Login',
    nav: {
      home: 'Início',
      ai: 'Maloxie AI',
      planner: 'Estudos',
      meals: 'Refeições',
      workout: 'Treinos',
      body: 'Progresso',
      habits: 'Hábitos',
    },
    auth: {
      signInGoogle: 'Entrar com o Google',
      signingIn: 'Entrando...',
      signOut: 'Sair',
      signInPromptSidebar: 'Entre uma vez com o Google para sincronizar as cinco ferramentas.',
      checkingSession: 'Verificando sessão...',
      dismiss: 'Dispensar',
      useDemo: 'Usar demo',
      offlineSignInHint:
        'Você está offline — reconecte-se para entrar com o Google ou use a demo offline.',
      demoModeTitle: 'Modo demo',
      demoModeBadge: 'Demo · Local',
      demoModeDesc: 'Explorando dados de exemplo. Entre com o Google para salvar e sincronizar sua conta.',
      exitDemo: 'Sair da demo',
    },
    aria: {
      closeNav: 'Fechar navegação',
      openNav: 'Abrir navegação',
      closeDialog: 'Fechar janela',
      openCalendar: 'Abrir agenda',
    },
    alerts: {
      enableAlerts: 'Ativar alertas',
      notificationsActiveTitle: 'Notificações ativas',
      notificationsActiveBody: 'Cronômetros e lembretes de hábitos avisarão automaticamente.',
      offlineBanner: 'Modo offline — Dados em cache ativos',
    },
    pwa: {
      addToHomeScreen: 'Adicionar à tela inicial',
      installApp: 'Instalar app',
      installTitle: 'Instalar Maloxie Forge',
      installSubtitle: 'Abra em tela cheia com cache offline no Android, iPhone ou iPad.',
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Instalar no Android',
      androidHintPrompt: 'Toque acima para instalar rápido ou siga os passos do navegador:',
      androidStep1: 'Abra o menu do navegador (⋮) no canto superior direito do Chrome ou Edge.',
      androidStep2: 'Toque em Instalar app ou Adicionar à tela inicial.',
      androidStep3: 'Confirme tocando em Instalar para adicionar ao seu celular.',
      iosStep1: 'Toque no botão Compartilhar na barra do Safari.',
      iosStep2: 'Role para baixo, toque em Adicionar à Tela de Início e confirme.',
      gotIt: 'Entendi',
    },
    contact: {
      buttonLabel: 'Contato / Suporte',
      title: 'Precisa de ajuda?',
      subtitle: 'Se encontrar qualquer problema, erro ou dúvida, envie um e-mail a qualquer momento.',
      emailLabel: 'E-mail de suporte',
      openEmailApp: 'Enviar e-mail',
      copyEmail: 'Copiar e-mail',
      copied: 'Copiado',
      close: 'Fechar',
    },
    signIn: {
      heroTitle: 'Entre para abrir seu espaço unificado.',
      heroDescription:
        'Estudos, refeições, treinos, medidas corporais, hábitos diários e Maloxie AI em um único login Google com sincronização em tempo real e modo offline.',
      footerNote: 'Conta privada · Sincronizado no desktop, iPad e celular',
      includedTitle: 'Incluído no seu espaço',
      includedSubtitle: 'Seis ferramentas conectadas liberadas assim que você entrar.',
      modules: {
        ai: 'Inteligência integrada lendo seus dados ao vivo nas cinco ferramentas.',
        planner: 'Agenda por blocos, timer Pomodoro e média ponderada de notas.',
        meals: 'Calendário de refeições, metas de macros, receitas e lista de compras.',
        workout: 'Registro série por série, timer de descanso e recordes automáticos.',
        body: 'Gráficos de peso, medidas em 8 pontos, ajuste de roupas e metas.',
        habits: 'Grade de 7 dias, proteção de sequência e lembretes agendados.',
      },
    },
    home: {
      welcomePrefix: 'Bem-vindo de volta',
      overviewTitle: 'Visão geral Maloxie Forge',
      overviewSubtitle:
        'Estudos, nutrição, força, corpo e rituais diários sincronizados em um só espaço.',
      cloudSyncActive: 'Sincronização ativa',
      dailyMomentum: 'Ritmo diário',
      capacityHeading: (pct) => `Seu espaço está em ${pct}% da capacidade hoje.`,
      momentumDesc: 'Progresso combinado entre estudo, hábitos e calorias planejadas.',
      studyFocus: 'Foco de estudo',
      habitsDone: 'Hábitos feitos',
      plannedKcal: 'kcal planejadas',
      dailyPace: 'Ritmo do dia',
      askMaloxieAi: 'Perguntar à Maloxie AI',
      openStudyPlanner: 'Abrir Estudos',
      dailyNutrition: 'Nutrição diária',
      bodyProgress: 'Progresso corporal',
      habitsTraining: 'Hábitos & Treino',
      goalLabel: 'Meta',
      openTasksSuffix: 'tarefas abertas',
      targetLabel: 'Meta',
      checkInsLogged: 'pesagens',
      workoutsLabel: 'treinos',
      topStreakSuffix: 'maior sequência',
      noBlocksToday: 'Nenhum bloco de estudo agendado para hoje.',
      openAction: 'Abrir',
      prioritySuffix: 'prioridade',
      modules: {
        ai: {
          kicker: 'Inteligência integrada',
          desc: 'Um assistente único lendo blocos de estudo, macros, recordes, peso e hábitos.',
          metricLabel: 'Cobertura · Motor',
          metricValue: '5 módulos · Integrado',
        },
        planner: {
          kicker: 'Estúdio acadêmico',
          desc: 'Horários em blocos, Pomodoro, notas ponderadas, provas e folhas imprimíveis.',
          metricLabel: 'Foco hoje · tarefas',
        },
        meals: {
          kicker: 'Cozinha & Macros',
          desc: 'Calendário semanal, biblioteca de receitas, lista escalada e preparo.',
          metricLabel: 'Planejado · meta',
        },
        workout: {
          kicker: 'Força & Progressão',
          desc: 'Registro de séries, timer de descanso, PRs automáticos e modelos de treino.',
          metricLabel: 'Última sessão',
          emptyValue: 'Pronto para o primeiro treino',
        },
        body: {
          kicker: 'Medidas & Evolução',
          desc: 'Tendência de peso, fita em 8 pontos, fotos comparativas e conquistas.',
          metricLabel: 'Última pesagem',
          emptyValue: 'Sem pesagens ainda',
        },
        habits: {
          kicker: 'Rituais & Sequências',
          desc: 'Grade de 7 dias, congelamento de sequência, notas, tags e lembretes.',
          metricLabel: 'Concluídos hoje',
        },
      },
    },
    guide: {
      buttonLabel: 'Guia rápido',
      modalTitle: 'Bem-vindo ao Maloxie Forge',
      modalSubtitle: 'Exemplos visuais para aproveitar todo o seu espaço.',
      skip: 'Pular',
      back: 'Voltar',
      next: 'Próximo',
      getStarted: 'Começar a usar',
      openExample: 'Experimentar',
      examplesHeading: 'Exemplos rápidos para começar',
      examplesSubheading: 'Clique em qualquer prévia para abrir a ferramenta.',
      dismissExamples: 'Ocultar',
      steps: {
        study: {
          title: 'Organize blocos e foque com Pomodoro',
          desc: 'Adicione horários de estudo, inicie o timer de 25 min e conclua tarefas prioritárias.',
          tip: 'Exemplo: agende um bloco de foco pela manhã para bater sua meta mais cedo.',
          blockTitle: 'Revisão de algoritmos',
          taskTitle: 'Concluir lista #4',
          action: 'Abrir Estudos',
        },
        meals: {
          title: 'Planeje refeições, macros e compras',
          desc: 'Escolha receitas no calendário para calcular calorias, proteínas e lista de mercado.',
          tip: 'Exemplo: monte a semana uma vez e marque o que já tem na despensa.',
          recipeTitle: 'Bowl de salmão grelhado',
          macroLabel: '620 kcal · 44g proteína',
          action: 'Abrir Refeições',
        },
        fitness: {
          title: 'Registre séries e acompanhe o corpo',
          desc: 'Anote peso e repetições para detectar recordes e visualizar sua tendência de peso.',
          tip: 'Exemplo: marque cada série concluída para calcular o 1RM automaticamente.',
          exerciseTitle: 'Supino reto',
          prLabel: '80 kg × 8 · Novo PR',
          trendLabel: 'Tendência 76,4 → 74,8 kg',
          action: 'Abrir Treinos',
        },
        habitsAi: {
          title: 'Mantenha sequências e use a Maloxie AI',
          desc: 'Marque hábitos na grade de 7 dias com lembretes e pergunte à Maloxie AI sobre tudo.',
          tip: 'Exemplo: ative um lembrete matinal no seu hábito principal.',
          habitTitle: 'Beber 2,5 L por dia',
          aiPrompt: 'No que devo focar hoje?',
          aiReply: 'Conclua 2 blocos de estudo e registre o jantar para chegar a 85%.',
          action: 'Perguntar à Maloxie AI',
        },
      },
    },
  },
  es: {
    languageLabel: 'Idioma',
    suiteTagline: 'Suite Unificada · Un Acceso',
    nav: {
      home: 'Inicio',
      ai: 'Maloxie AI',
      planner: 'Estudios',
      meals: 'Comidas',
      workout: 'Entreno',
      body: 'Progreso',
      habits: 'Hábitos',
    },
    auth: {
      signInGoogle: 'Iniciar sesión con Google',
      signingIn: 'Iniciando...',
      signOut: 'Cerrar sesión',
      signInPromptSidebar: 'Inicia sesión una vez con Google para sincronizar tus cinco herramientas.',
      checkingSession: 'Verificando sesión...',
      dismiss: 'Cerrar',
      useDemo: 'Usar demo',
      offlineSignInHint:
        'Estás sin conexión — reconéctate para iniciar con Google o usa la demo sin conexión.',
      demoModeTitle: 'Modo demo',
      demoModeBadge: 'Demo · Local',
      demoModeDesc: 'Explorando datos de ejemplo. Inicia sesión con Google para guardar y sincronizar.',
      exitDemo: 'Salir de la demo',
    },
    aria: {
      closeNav: 'Cerrar menú',
      openNav: 'Abrir menú',
      closeDialog: 'Cerrar ventana',
      openCalendar: 'Abrir calendario',
    },
    alerts: {
      enableAlerts: 'Activar alertas',
      notificationsActiveTitle: 'Notificaciones activas',
      notificationsActiveBody: 'Los temporizadores y recordatorios de hábitos te avisarán automáticamente.',
      offlineBanner: 'Modo sin conexión — Datos en caché activos',
    },
    pwa: {
      addToHomeScreen: 'Añadir a pantalla de inicio',
      installApp: 'Instalar app',
      installTitle: 'Instalar Maloxie Forge',
      installSubtitle: 'Ábrelo en pantalla completa y sin conexión en Android, iPhone o iPad.',
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Instalar en Android',
      androidHintPrompt: 'Toca arriba para instalar o sigue los pasos de tu navegador:',
      androidStep1: 'Abre el menú del navegador (⋮) arriba a la derecha en Chrome o Edge.',
      androidStep2: 'Toca Instalar aplicación o Añadir a pantalla de inicio.',
      androidStep3: 'Confirma tocando Instalar para añadirlo a tu pantalla.',
      iosStep1: 'Toca el botón Compartir en la barra de Safari.',
      iosStep2: 'Desliza, toca Añadir a pantalla de inicio y confirma Añadir.',
      gotIt: 'Entendido',
    },
    contact: {
      buttonLabel: 'Contacto / Soporte',
      title: '¿Necesitas ayuda?',
      subtitle: 'Si tienes algún problema, error o pregunta, escríbenos cuando quieras.',
      emailLabel: 'Correo de soporte',
      openEmailApp: 'Enviar correo',
      copyEmail: 'Copiar correo',
      copied: 'Copiado',
      close: 'Cerrar',
    },
    signIn: {
      heroTitle: 'Inicia sesión para abrir tu espacio unificado.',
      heroDescription:
        'Estudio, comidas, entrenamiento, medidas corporales, hábitos y Maloxie AI en un solo inicio de sesión con sincronización en tiempo real y caché sin conexión.',
      footerNote: 'Espacio privado por cuenta · Sincronizado en PC, iPad y móvil',
      includedTitle: 'Incluido en tu espacio',
      includedSubtitle: 'Seis herramientas conectadas disponibles al iniciar sesión.',
      modules: {
        ai: 'Inteligencia integrada que lee tus registros en vivo de las cinco herramientas.',
        planner: 'Horarios por bloques, temporizador Pomodoro y notas ponderadas.',
        meals: 'Calendario de comidas, macros, recetas y lista de compras escalable.',
        workout: 'Seguimiento serie por serie, descanso y récords automáticos.',
        body: 'Evolución de peso, medidas en 8 zonas, ajuste de ropa y metas.',
        habits: 'Cuadrícula de 7 días, protectores de racha y recordatorios.',
      },
    },
    home: {
      welcomePrefix: 'Hola de nuevo',
      overviewTitle: 'Resumen de Maloxie Forge',
      overviewSubtitle:
        'Estudio, nutrición, fuerza, cuerpo y rituales diarios sincronizados en un solo lugar.',
      cloudSyncActive: 'Sincronización activa',
      dailyMomentum: 'Impulso diario',
      capacityHeading: (pct) => `Tu espacio está al ${pct}% de capacidad hoy.`,
      momentumDesc: 'Progreso combinado entre estudio, hábitos y calorías planificadas.',
      studyFocus: 'Estudio',
      habitsDone: 'Hábitos',
      plannedKcal: 'kcal previstas',
      dailyPace: 'Ritmo diario',
      askMaloxieAi: 'Preguntar a Maloxie AI',
      openStudyPlanner: 'Abrir Estudios',
      dailyNutrition: 'Nutrición diaria',
      bodyProgress: 'Progreso corporal',
      habitsTraining: 'Hábitos y entreno',
      goalLabel: 'Meta',
      openTasksSuffix: 'tareas abiertas',
      targetLabel: 'Objetivo',
      checkInsLogged: 'registros',
      workoutsLabel: 'entrenos',
      topStreakSuffix: 'mejor racha',
      noBlocksToday: 'Aún no hay bloques de estudio programados para hoy.',
      openAction: 'Abrir',
      prioritySuffix: 'prioridad',
      modules: {
        ai: {
          kicker: 'Inteligencia integrada',
          desc: 'Un asistente unificado que lee tus bloques, macros, récords, peso y rachas.',
          metricLabel: 'Cobertura · Motor',
          metricValue: '5 módulos · Integrado',
        },
        planner: {
          kicker: 'Estudio académico',
          desc: 'Horarios en bloques, Pomodoro, notas ponderadas, exámenes e impresión.',
          metricLabel: 'Foco hoy · tareas',
        },
        meals: {
          kicker: 'Cocina y macros',
          desc: 'Calendario semanal, recetas, lista de compras adaptada y preparación.',
          metricLabel: 'Planeado · objetivo',
        },
        workout: {
          kicker: 'Fuerza y sobrecarga',
          desc: 'Registro de series, temporizador de descanso, PRs automáticos y plantillas.',
          metricLabel: 'Última sesión',
          emptyValue: 'Listo para tu primera sesión',
        },
        body: {
          kicker: 'Medidas y evolución',
          desc: 'Tendencias de peso, cinta de 8 zonas, fotos y logros no numéricos.',
          metricLabel: 'Último pesaje',
          emptyValue: 'Sin registros aún',
        },
        habits: {
          kicker: 'Rituales y rachas',
          desc: 'Cuadrícula de 7 días, congelar racha, notas, etiquetas y recordatorios.',
          metricLabel: 'Completados hoy',
        },
      },
    },
    guide: {
      buttonLabel: 'Guía rápida',
      modalTitle: 'Bienvenido a Maloxie Forge',
      modalSubtitle: 'Ejemplos visuales para empezar a usar tu espacio.',
      skip: 'Omitir',
      back: 'Atrás',
      next: 'Siguiente',
      getStarted: 'Empezar',
      openExample: 'Probar',
      examplesHeading: 'Ejemplos rápidos para empezar',
      examplesSubheading: 'Haz clic en cualquier vista previa para abrir la herramienta.',
      dismissExamples: 'Ocultar',
      steps: {
        study: {
          title: 'Organiza bloques y enfócate con Pomodoro',
          desc: 'Añade bloques de estudio, inicia el temporizador de 25 min y completa tareas clave.',
          tip: 'Ejemplo: reserva un bloque profundo por la mañana para cumplir tu meta.',
          blockTitle: 'Repaso de algoritmos',
          taskTitle: 'Terminar ejercicios #4',
          action: 'Abrir Estudios',
        },
        meals: {
          title: 'Planifica comidas, macros y compras',
          desc: 'Asigna recetas al calendario para calcular calorías, proteína y lista de compras.',
          tip: 'Ejemplo: planifica la semana una vez y marca lo que ya tienes en casa.',
          recipeTitle: 'Bowl de salmón a la plancha',
          macroLabel: '620 kcal · 44g proteína',
          action: 'Abrir Comidas',
        },
        fitness: {
          title: 'Registra series y sigue tu progreso',
          desc: 'Anota peso y repeticiones para detectar récords y ver tu tendencia de peso.',
          tip: 'Ejemplo: marca cada serie completada para calcular el 1RM automáticamente.',
          exerciseTitle: 'Press de banca',
          prLabel: '80 kg × 8 · Récord',
          trendLabel: 'Tendencia 76,4 → 74,8 kg',
          action: 'Abrir Entreno',
        },
        habitsAi: {
          title: 'Mantén rachas y pregunta a Maloxie AI',
          desc: 'Marca hábitos en la cuadrícula de 7 días con recordatorios y consulta a Maloxie AI.',
          tip: 'Ejemplo: configura un recordatorio matutino en tu hábito principal.',
          habitTitle: 'Beber 2,5 L diarios',
          aiPrompt: '¿En qué debería enfocarme hoy?',
          aiReply: 'Completa 2 bloques de estudio y registra la cena para llegar al 85%.',
          action: 'Preguntar a Maloxie AI',
        },
      },
    },
  },
  it: {
    languageLabel: 'Lingua',
    suiteTagline: 'Suite Unificata · Un Accesso',
    nav: {
      home: 'Home',
      ai: 'Maloxie AI',
      planner: 'Studio',
      meals: 'Pasti',
      workout: 'Allenamento',
      body: 'Progressi',
      habits: 'Abitudini',
    },
    auth: {
      signInGoogle: 'Accedi con Google',
      signingIn: 'Accesso...',
      signOut: 'Esci',
      signInPromptSidebar: 'Accedi una volta con Google per sincronizzare i cinque strumenti.',
      checkingSession: 'Verifica della sessione...',
      dismiss: 'Chiudi',
      useDemo: 'Usa demo',
      offlineSignInHint:
        'Sei offline — riconnettiti per accedere con Google o usa la demo offline.',
      demoModeTitle: 'Modalità demo',
      demoModeBadge: 'Demo · Locale',
      demoModeDesc: 'Stai esplorando dati di esempio. Accedi con Google per salvare e sincronizzare.',
      exitDemo: 'Esci dalla demo',
    },
    aria: {
      closeNav: 'Chiudi menu',
      openNav: 'Apri menu',
      closeDialog: 'Chiudi finestra',
      openCalendar: 'Apri calendario',
    },
    alerts: {
      enableAlerts: 'Attiva avvisi',
      notificationsActiveTitle: 'Notifiche attive',
      notificationsActiveBody: 'Timer e promemoria abitudini ti avviseranno automaticamente.',
      offlineBanner: 'Modalità offline — Dati in cache attivi',
    },
    pwa: {
      addToHomeScreen: 'Aggiungi alla schermata Home',
      installApp: 'Installa app',
      installTitle: 'Installa Maloxie Forge',
      installSubtitle: 'Apri a schermo intero con cache offline su Android, iPhone o iPad.',
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Installa su Android',
      androidHintPrompt: 'Tocca sopra per installare o segui i passaggi del browser:',
      androidStep1: 'Apri il menu del browser (⋮) in alto a destra su Chrome o Edge.',
      androidStep2: 'Tocca Installa app o Aggiungi a schermata Home.',
      androidStep3: 'Conferma toccando Installa per aggiungerla al dispositivo.',
      iosStep1: 'Tocca il pulsante Condividi nella barra di Safari.',
      iosStep2: 'Scorri, tocca Aggiungi alla schermata Home e conferma Aggiungi.',
      gotIt: 'Ho capito',
    },
    contact: {
      buttonLabel: 'Contatta il supporto',
      title: 'Hai bisogno di aiuto?',
      subtitle: 'In caso di problemi, bug o domande, scrivici in qualsiasi momento.',
      emailLabel: 'Email di supporto',
      openEmailApp: 'Invia email',
      copyEmail: 'Copia email',
      copied: 'Copiato',
      close: 'Chiudi',
    },
    signIn: {
      heroTitle: 'Accedi per aprire il tuo spazio unificato.',
      heroDescription:
        'Studio, pasti, allenamenti, misure corporee, abitudini e Maloxie AI riuniti in un unico accesso Google con sincronizzazione cloud e supporto offline.',
      footerNote: 'Spazio privato per account · Sincronizzato su desktop, iPad e mobile',
      includedTitle: 'Incluso nel tuo spazio',
      includedSubtitle: 'Sei strumenti collegati subito pronti dopo l’accesso.',
      modules: {
        ai: 'Intelligenza integrata che legge i dati in tempo reale dai cinque strumenti.',
        planner: 'Pianificazione a blocchi, timer Pomodoro e voti ponderati.',
        meals: 'Calendario pasti, macro, ricette e lista della spesa scalabile.',
        workout: 'Tracciamento serie per serie, recupero e record automatici.',
        body: 'Andamento peso, misure su 8 punti, vestibilità e traguardi.',
        habits: 'Griglia 7 giorni, salvagente serie e promemoria orari.',
      },
    },
    home: {
      welcomePrefix: 'Bentornato',
      overviewTitle: 'Panoramica Maloxie Forge',
      overviewSubtitle:
        'Studio, nutrizione, forza, corpo e rituali quotidiani sincronizzati in un unico spazio.',
      cloudSyncActive: 'Sync cloud attiva',
      dailyMomentum: 'Slancio quotidiano',
      capacityHeading: (pct) => `Il tuo spazio è al ${pct}% di capacità oggi.`,
      momentumDesc: 'Progressi combinati tra studio, abitudini e calorie pianificate.',
      studyFocus: 'Studio',
      habitsDone: 'Abitudini',
      plannedKcal: 'kcal previste',
      dailyPace: 'Ritmo del giorno',
      askMaloxieAi: 'Chiedi a Maloxie AI',
      openStudyPlanner: 'Apri Studio',
      dailyNutrition: 'Nutrizione',
      bodyProgress: 'Progressi corpo',
      habitsTraining: 'Abitudini e sport',
      goalLabel: 'Obiettivo',
      openTasksSuffix: 'attività aperte',
      targetLabel: 'Target',
      checkInsLogged: 'misurazioni',
      workoutsLabel: 'allenamenti',
      topStreakSuffix: 'serie migliore',
      noBlocksToday: 'Nessun blocco di studio programmato per oggi.',
      openAction: 'Apri',
      prioritySuffix: 'priorità',
      modules: {
        ai: {
          kicker: 'Intelligenza integrata',
          desc: 'Un assistente unico che legge studio, macro, record, peso e abitudini.',
          metricLabel: 'Copertura · Motore',
          metricValue: '5 moduli · Integrato',
        },
        planner: {
          kicker: 'Studio accademico',
          desc: 'Orari a blocchi, Pomodoro, voti ponderati, esami e fogli stampabili.',
          metricLabel: 'Focus oggi · attività',
        },
        meals: {
          kicker: 'Cucina e macro',
          desc: 'Calendario settimanale, ricettario, spesa scalata e preparazione.',
          metricLabel: 'Pianificato · target',
        },
        workout: {
          kicker: 'Forza e progressione',
          desc: 'Log delle serie, timer di recupero, PR automatici e schede.',
          metricLabel: 'Ultima sessione',
          emptyValue: 'Pronto per la prima sessione',
        },
        body: {
          kicker: 'Misure e trasformazione',
          desc: 'Trend peso/grasso, misure 8 siti, foto comparative e risultati.',
          metricLabel: 'Ultima pesata',
          emptyValue: 'Nessuna pesata',
        },
        habits: {
          kicker: 'Rituali e serie',
          desc: 'Griglia 7 giorni, pausa serie, note, tag e promemoria locali.',
          metricLabel: 'Completate oggi',
        },
      },
    },
    guide: {
      buttonLabel: 'Guida rapida',
      modalTitle: 'Benvenuto su Maloxie Forge',
      modalSubtitle: 'Esempi visivi per usare al meglio il tuo spazio.',
      skip: 'Salta',
      back: 'Indietro',
      next: 'Avanti',
      getStarted: 'Inizia',
      openExample: 'Prova ora',
      examplesHeading: 'Esempi rapidi per iniziare',
      examplesSubheading: 'Tocca un’anteprima per aprire subito lo strumento.',
      dismissExamples: 'Nascondi',
      steps: {
        study: {
          title: 'Pianifica a blocchi e usa il Pomodoro',
          desc: 'Aggiungi sessioni di studio, avvia il timer da 25 min e spunta le attività prioritarie.',
          tip: 'Esempio: imposta un blocco di concentrazione al mattino per anticipare l’obiettivo.',
          blockTitle: 'Ripasso algoritmi',
          taskTitle: 'Completare esercizi #4',
          action: 'Apri Studio',
        },
        meals: {
          title: 'Organizza pasti, macro e spesa',
          desc: 'Aggiungi ricette al calendario per calcolare calorie, proteine e lista della spesa.',
          tip: 'Esempio: pianifica la settimana una volta e spunta ciò che hai già in dispensa.',
          recipeTitle: 'Bowl di salmone scottato',
          macroLabel: '620 kcal · 44g proteine',
          action: 'Apri Pasti',
        },
        fitness: {
          title: 'Registra serie e segui i progressi',
          desc: 'Inserisci peso e ripetizioni per rilevare record e monitorare l’andamento del peso.',
          tip: 'Esempio: spunta ogni serie completata per calcolare subito il 1RM stimato.',
          exerciseTitle: 'Panca piana',
          prLabel: '80 kg × 8 · Record',
          trendLabel: 'Trend 76,4 → 74,8 kg',
          action: 'Apri Allenamento',
        },
        habitsAi: {
          title: 'Mantieni le serie e chiedi a Maloxie AI',
          desc: 'Spunta le abitudini nella griglia 7 giorni con promemoria e interroga Maloxie AI.',
          tip: 'Esempio: aggiungi un promemoria mattutino alla tua abitudine principale.',
          habitTitle: 'Bere 2,5 L al giorno',
          aiPrompt: 'Su cosa dovrei concentrarmi oggi?',
          aiReply: 'Completa 2 blocchi di studio e registra la cena per arrivare all’85%.',
          action: 'Chiedi a Maloxie AI',
        },
      },
    },
  },
  ja: {
    languageLabel: '言語',
    suiteTagline: '統合ワークスペース · ワンログイン',
    nav: {
      home: 'ホーム',
      ai: 'Maloxie AI',
      planner: '学習プラン',
      meals: '食事プラン',
      workout: 'トレーニング',
      body: 'ボディ記録',
      habits: '習慣トラッカー',
    },
    auth: {
      signInGoogle: 'Googleでサインイン',
      signingIn: 'サインイン中...',
      signOut: 'サインアウト',
      signInPromptSidebar: 'Googleでサインインして5つのツールを同期します。',
      checkingSession: 'セッションを確認中...',
      dismiss: '閉じる',
      useDemo: 'デモを使う',
      offlineSignInHint:
        'オフラインです — Googleログインには接続が必要ですが、「デモを使う」はオフラインで利用できます。',
      demoModeTitle: 'デモモード',
      demoModeBadge: 'デモ · ローカル',
      demoModeDesc: 'サンプルデータを表示中です。保存・同期するにはGoogleでサインインしてください。',
      exitDemo: 'デモを終了',
    },
    aria: {
      closeNav: 'メニューを閉じる',
      openNav: 'メニューを開く',
      closeDialog: 'ダイアログを閉じる',
      openCalendar: 'カレンダーを開く',
    },
    alerts: {
      enableAlerts: '通知を有効にする',
      notificationsActiveTitle: '通知が有効です',
      notificationsActiveBody: 'タイマーと習慣リマインダーを自動でお知らせします。',
      offlineBanner: 'オフラインモード — キャッシュデータを使用中',
    },
    pwa: {
      addToHomeScreen: 'ホーム画面に追加',
      installApp: 'アプリをインストール',
      installTitle: 'Maloxie Forge をインストール',
      installSubtitle: 'Android、iPhone、iPadで全画面かつオフライン対応で起動できます。',
      androidTab: 'Android',
      iosTab: 'iPhone / iPad',
      installNowAndroid: 'Androidにインストール',
      androidHintPrompt: '上からすぐにインストールするか、ブラウザの手順に従ってください：',
      androidStep1: 'ChromeまたはEdgeの右上メニュー (⋮) を開きます。',
      androidStep2: '「アプリをインストール」または「ホーム画面に追加」をタップします。',
      androidStep3: '「インストール」を押してホーム画面に追加します。',
      iosStep1: 'Safariツールバーの「共有」ボタンをタップします。',
      iosStep2: '下にスクロールして「ホーム画面に追加」をタップし、「追加」を確定します。',
      gotIt: '了解',
    },
    contact: {
      buttonLabel: 'お問い合わせ',
      title: 'お困りですか？',
      subtitle: '不具合や問題、ご質問があればいつでもメールでご連絡ください。',
      emailLabel: 'サポートメール',
      openEmailApp: 'メールを送る',
      copyEmail: 'メールをコピー',
      copied: 'コピー済み',
      close: '閉じる',
    },
    signIn: {
      heroTitle: 'サインインして統合ワークスペースを開きましょう。',
      heroDescription:
        '学習管理、食事準備、筋トレ記録、体組成ログ、習慣トラッカー、Maloxie AIを1つのGoogleログインでリアルタイム同期・オフライン対応で利用できます。',
      footerNote: 'アカウントごとに保護 · PC・iPad・スマホで同期',
      includedTitle: 'ワークスペースの内容',
      includedSubtitle: 'サインイン後すぐに6つの連携ツールが使えます。',
      modules: {
        ai: '5つのツールの最新データを読み取る内蔵アシスタント。',
        planner: '時間ブロック管理、ポモドーロタイマー、加重成績管理。',
        meals: '複数週の献立カレンダー、PFC目標、レシピ、買い物リスト。',
        workout: 'セット単位の負荷記録、休憩タイマー、PR自動検出。',
        body: '体重推移、8部位の採寸ログ、サイズ感、マイルストーン。',
        habits: '7日間継続グリッド、ストリーク凍結、時刻リマインダー。',
      },
    },
    home: {
      welcomePrefix: 'おかえりなさい',
      overviewTitle: 'Maloxie Forge 概要',
      overviewSubtitle:
        '学習・栄養・筋トレ・体組成・習慣をひとつのワークスペースで同期。',
      cloudSyncActive: 'クラウド同期中',
      dailyMomentum: '今日のモメンタム',
      capacityHeading: (pct) => `今日の達成率は ${pct}% です。`,
      momentumDesc: '学習目標・習慣チェック・計画カロリーの総合進捗です。',
      studyFocus: '学習時間',
      habitsDone: '完了習慣',
      plannedKcal: '計画 kcal',
      dailyPace: '今日のペース',
      askMaloxieAi: 'Maloxie AIに聞く',
      openStudyPlanner: '学習プランを開く',
      dailyNutrition: '今日の栄養',
      bodyProgress: 'ボディ記録',
      habitsTraining: '習慣とトレーニング',
      goalLabel: '目標',
      openTasksSuffix: '件の未完了',
      targetLabel: '目標',
      checkInsLogged: '件記録済み',
      workoutsLabel: '回の記録',
      topStreakSuffix: '最長連続',
      noBlocksToday: '今日の学習ブロックはまだ予定されていません。',
      openAction: '開く',
      prioritySuffix: '優先度',
      modules: {
        ai: {
          kicker: '内蔵データ分析',
          desc: '学習ブロック・栄養・PR・体重推移・習慣を一括分析するアシスタント。',
          metricLabel: '対応範囲 · エンジン',
          metricValue: '全5モジュール · 内蔵',
        },
        planner: {
          kicker: '学習スタジオ',
          desc: '時間ブロック、ポモドーロ集中、加重成績、試験管理、印刷シート。',
          metricLabel: '今日の学習 · タスク',
        },
        meals: {
          kicker: 'キッチン＆栄養',
          desc: '献立カレンダー、レシピ集、人数調整付き買い物リスト、準備管理。',
          metricLabel: '計画 · 目標',
        },
        workout: {
          kicker: '筋力＆負荷管理',
          desc: '漸進的過負荷ログ、休憩タイマー、PR自動検出、分割テンプレート。',
          metricLabel: '最新セッション',
          emptyValue: '最初の記録を始めましょう',
        },
        body: {
          kicker: '採寸＆変化',
          desc: '体重・体脂肪推移、8部位採寸、比較写真、服のサイズ記録。',
          metricLabel: '最新体重',
          emptyValue: 'まだ記録がありません',
        },
        habits: {
          kicker: '毎日の習慣',
          desc: '7日継続グリッド、凍結トークン、メモ・タグ、ローカル通知。',
          metricLabel: '今日の完了数',
        },
      },
    },
    guide: {
      buttonLabel: 'ガイド',
      modalTitle: 'Maloxie Forge へようこそ',
      modalSubtitle: '使い方がひと目でわかるビジュアル例です。',
      skip: 'スキップ',
      back: '戻る',
      next: '次へ',
      getStarted: '使い始める',
      openExample: '試してみる',
      examplesHeading: 'すぐ試せる使用例',
      examplesSubheading: 'プレビューをクリックするとそのツールが開きます。',
      dismissExamples: '非表示',
      steps: {
        study: {
          title: '時間ブロックとポモドーロで集中',
          desc: 'タイムラインに学習ブロックを追加し、25分タイマーで集中してタスクを完了できます。',
          tip: '例：午前中に集中ブロックを1つ入れると目標を達成しやすくなります。',
          blockTitle: 'アルゴリズム復習',
          taskTitle: '課題セット #4 を完了',
          action: '学習プランを開く',
        },
        meals: {
          title: '献立・栄養バランス・買い物リスト',
          desc: 'カレンダーにレシピを入れると、カロリー・たんぱく質・買い物リストが自動計算されます。',
          tip: '例：1週間分まとめて設定し、家にある食材をチェックで除外できます。',
          recipeTitle: 'サーモンボウル',
          macroLabel: '620 kcal · P 44g',
          action: '食事プランを開く',
        },
        fitness: {
          title: '筋トレセット記録と体組成グラフ',
          desc: '重量と回数を記録するとPRを自動検出し、体重の推移グラフもひと目で確認できます。',
          tip: '例：各セットを完了にすると推定1RMと総負荷が自動で更新されます。',
          exerciseTitle: 'ベンチプレス',
          prLabel: '80 kg × 8 · 新記録',
          trendLabel: '推移 76.4 → 74.8 kg',
          action: 'トレーニングを開く',
        },
        habitsAi: {
          title: '毎日の習慣と Maloxie AI',
          desc: '7日グリッドとリマインダーで継続し、5つのツール全体を Maloxie AI に相談できます。',
          tip: '例：朝のリマインダーを設定すると連続記録を途切れさせずに続けられます。',
          habitTitle: '毎日 2.5L 水分補給',
          aiPrompt: '今日は何に集中すべき？',
          aiReply: '学習ブロックを2つと夕食の記録で達成率85%に到達します。',
          action: 'Maloxie AIに聞く',
        },
      },
    },
  },
};

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGE_OPTIONS.find((l) => l.code === code) || LANGUAGE_OPTIONS[0];
}
