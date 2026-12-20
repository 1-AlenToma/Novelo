
//const isDev = process.env.APP_ENV === "development";
//console.log(`Running in ${isDev ? "development" : "production"} env`);

export default {
  "name": "Novelo",
  "slug": "Novelo",
  "version": "1.5.5",
  "orientation": "default",
  "icon": "./assets/ic_launcher_round.png",
  "scheme": "novels",
  "userInterfaceStyle": "automatic",
  "newArchEnabled": true,
  "splash": {
    "image": "./assets/sp.png",
    "resizeMode": "contain",
    "backgroundColor": "#ffffff"
  },
  "assetBundlePatterns": [
    "**/*"
  ],
  "autolinking": {
    "legacy_shallowReactNativeLinking": true,
    "searchPaths": ["../../node_modules", "node_modules"]
  },
  "ios": {
    "supportsTablet": true,
    "bundleIdentifier": "com.alentoma.Novelo"
  },
  "android": {
    "softwareKeyboardLayoutMode": "pan",
    "permissions": [
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.FOREGROUND_SERVICE_DATA_SYNC",
      "android.permission.INTERNET",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.VIBRATE",
      "android.permission.WAKE_LOCK",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.MANAGE_EXTERNAL_STORAGE",
      "android.permission.DOWNLOAD_WITHOUT_NOTIFICATION",
      "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK"
    ],
    "adaptiveIcon": {
      "foregroundImage": "./assets/ic_launcher_foreground.png",
      "backgroundColor": "#ffffff"
    },
    "package": "com.alentoma.Novelo"
  },
  "web": {
    "favicon": "./assets/ic_launcher.png"
  },
  "plugins": [
    "onnxruntime-react-native",
    "expo-splash-screen",
    "react-native-zip-archive",
    [
      "expo-screen-orientation",
      {
        "initialOrientation": "DEFAULT"
      }
    ],
    "expo-sqlite",
    "expo-font",
    "expo-asset",
    "expo-status-bar"
  ],
  "extra": {
    "eas": {
      "projectId": "a31d9c33-fb94-4252-b9e7-a744705a994e"
    }
  },
  "runtimeVersion": "1.0.0",
  "updates": {
    "enabled": false,
    "url": "https://u.expo.dev/a31d9c33-fb94-4252-b9e7-a744705a994e",
    "checkAutomatically": "NEVER",
  }
}

