const sunflowerPopup = Swal.mixin({
    background: "#1c293b",
    color: "#ffffff",
    confirmButtonColor: "#f5c542",
    cancelButtonColor: "#475569",
    confirmButtonText: "OK",
    footer: "🌻 Smart Sunflower Care",
    customClass: {
        popup: "sunflower-popup",
        confirmButton: "sunflower-confirm"
    }
});

function showSuccess(message) {
    return sunflowerPopup.fire({
        icon: "success",
        title: "Success!",
        text: message
    });
}

function showError(message) {
    return sunflowerPopup.fire({
        icon: "error",
        title: "Error!",
        text: message
    });
}

function showWarning(message) {
    return sunflowerPopup.fire({
        icon: "warning",
        title: "Warning!",
        text: message
    });
}

function showInfo(message) {
    return sunflowerPopup.fire({
        icon: "info",
        title: "Information",
        text: message
    });
}

async function showConfirm(message, buttonText = "Yes, Continue") {

    const result = await sunflowerPopup.fire({
        icon: "question",
        title: "Are you sure?",
        text: message,
        showCancelButton: true,
        confirmButtonText: buttonText,
        cancelButtonText: "Cancel",
        reverseButtons: true
    });

    return result.isConfirmed;
}

const popupStyle = document.createElement("style");

popupStyle.textContent = `
    .sunflower-popup {
        border-radius: 20px !important;
        font-family: Arial, sans-serif !important;
        border: 1px solid #334155 !important;
        box-shadow: 0 10px 40px rgba(0,0,0,0.4) !important;
    }

    .sunflower-confirm {
        color: #101827 !important;
        font-weight: bold !important;
        border-radius: 10px !important;
    }

    .swal2-cancel {
        border-radius: 10px !important;
    }

    .swal2-footer {
        color: #f5c542 !important;
        border-top: 1px solid #334155 !important;
    }
`;

document.head.appendChild(popupStyle);