import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Définitif dès la première publication sur le Play Store.
  appId: "me.tilstack.bibludo",
  appName: "Bibludo",
  webDir: "out",
  backgroundColor: "#14305f",
  plugins: {
    // Écritures claires sur le bleu nuit, en haut et en bas de l'écran.
    SystemBars: { style: "DARK" },
  },
};

export default config;
