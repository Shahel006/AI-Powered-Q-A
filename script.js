const documentInput = document.getElementById("document");
const fileName = document.getElementById("file-name");

documentInput.addEventListener("change", () => {
    const selectedFile = documentInput.files[0];

    if (selectedFile) {
        fileName.textContent = `Selected: ${selectedFile.name}`;
    } else {
        fileName.textContent = "No study material added yet";
    }
});