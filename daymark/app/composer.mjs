import { capture } from "./capture.mjs";

const MESSAGES = {
  length: "Enter 1–80 characters.",
  save: "Could not save. Try again.",
};

export function bindComposer(add) {
  const form = document.querySelector("#composer");
  const titleInput = document.querySelector("#title");
  const areaInput = document.querySelector("#area");
  const errorBox = document.querySelector("#error");
  const addButton = document.querySelector("#add");
  let pending = false;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending) return;

    const task = capture({ title: titleInput.value, area: areaInput.value });
    if (task === null) {
      errorBox.textContent = MESSAGES.length;
      return;
    }

    errorBox.textContent = "";
    pending = true;
    addButton.disabled = true;
    try {
      await add(task);
      titleInput.value = "";
      titleInput.focus();
    } catch {
      errorBox.textContent = MESSAGES.save;
    } finally {
      pending = false;
      addButton.disabled = false;
    }
  });
}
