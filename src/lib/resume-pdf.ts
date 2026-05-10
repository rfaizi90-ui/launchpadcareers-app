export async function downloadElementAsPdf(el: HTMLElement, filename: string) {
  const html2pdf = (await import("html2pdf.js")).default as any;
  await html2pdf()
    .set({
      margin: 0,
      filename,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
      jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
    })
    .from(el)
    .save();
}