// dialogs.js
//
// In-app pop-ups. confirmAction() and notify() hand the dialog to
// <DialogHost /> (rendered once in App.js), which draws it inside the app on
// every platform, instead of the browser's own confirm()/alert() boxes.

let showDialog = null;

// Called by DialogHost to receive dialogs. Returns a cleanup function.
export function registerDialogHost(show) {
  showDialog = show;
  return () => {
    if (showDialog === show) showDialog = null;
  };
}

// Asks a yes/no question. Resolves true if the user confirms.
export function confirmAction(title, message, confirmText = "Confirm") {
  return new Promise((resolve) => {
    if (!showDialog) {
      resolve(false);
      return;
    }
    showDialog({
      title,
      message,
      buttons: [
        { text: "Cancel", style: "cancel", value: false },
        { text: confirmText, value: true },
      ],
      onClose: resolve,
    });
  });
}

// Shows a message with an OK button.
export function notify(title, message) {
  showDialog?.({
    title,
    message,
    buttons: [{ text: "OK", value: true }],
    onClose: () => {},
  });
}
