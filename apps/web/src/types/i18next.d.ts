import "i18next";
import common from "@/locales/en/common.json";
import app from "@/locales/en/app.json";
import landing from "@/locales/en/landing.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof common;
      app: typeof app;
      landing: typeof landing;
    };
  }
}
