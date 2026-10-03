export function initContact() {
document.querySelector("#contact-form").addEventListener("submit", event => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);
  const recipient = document.querySelector("#contact-email")
    .getAttribute("href").slice("mailto:".length);

  const subject = `Portfolio enquiry from ${data.get("name")}`;
  const body =
    `Name: ${data.get("name")}\n` +
    `Email: ${data.get("email")}\n\n${data.get("message")}`;

  location.href =
    `mailto:${recipient}?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`;
});
}
