// Versión para navegador del lector de tiques (la principal arrastra módulos de Node al servidor)
declare module "tesseract.js/dist/tesseract.min.js" {
  const T: typeof import("tesseract.js");
  export default T;
}
