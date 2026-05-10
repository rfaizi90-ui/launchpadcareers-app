export async function downloadElementAsPdf(el: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  await document.fonts?.ready;

  const sandbox = document.createElement("div");
  sandbox.style.position = "fixed";
  sandbox.style.left = "-10000px";
  sandbox.style.top = "0";
  sandbox.style.width = "816px";
  sandbox.style.background = "#ffffff";
  sandbox.style.pointerEvents = "none";

  const clone = el.cloneNode(true) as HTMLElement;
  const target = clone.matches("[data-resume-template]")
    ? clone
    : clone.querySelector<HTMLElement>("[data-resume-template]") || clone;

    target.style.transform = "none";
    target.style.boxShadow = "none";
    target.style.margin = "0";
    target.style.width = "816px";
    target.style.maxWidth = "816px";
    target.style.boxSizing = "border-box";
    sandbox.appendChild(target);
    document.body.appendChild(sandbox);

  try {
    await waitForImages(target);

    const width = target.scrollWidth || target.offsetWidth || 816;
    const height = target.scrollHeight || target.offsetHeight || 1056;
    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      scrollX: 0,
      scrollY: 0,
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.98);
    const pdf = new jsPDF({ unit: "in", format: "letter", orientation: "portrait" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, "JPEG", 0, position, pageWidth, imgHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, pageWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    pdf.save(filename);
  } finally {
    sandbox.remove();
  }
}

async function waitForImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
      if (img.complete && img.naturalWidth > 0) return;
      try {
        await img.decode();
      } catch {
        /* ignore failed optional images */
      }
    }),
  );
}
