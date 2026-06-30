/**
 * Product Module Utilities
 */

/**
 * Create product image gallery HTML
 */
function createProductGallery(images, productId) {
  console.log("Creating gallery for product:", productId, "Images:", images);

  // Filter out nulls/empties for the gallery display
  const validImages = (images || []).filter(img => img && img !== '' && img !== '__EMPTY__' && img !== 'null');

  if (validImages.length === 0) {
    console.log("No valid images found for product:", productId);
    return `<div class="bg-light rounded d-flex align-items-center justify-content-center" style="height: 80px;">
                <i class="fas fa-image text-muted"></i>
              </div>`;
  }

  if (validImages.length === 1) {
    const imageUrl = `${PRODUCT_CONSTANTS.IMAGE_UPLOAD_PATH}${validImages[0]}`;
    console.log("Single image URL:", imageUrl);
    return `<div class="single-image-container" onclick="openImageModal(${productId}, 0)">
                <img src="${imageUrl}" 
                     class="single-product-image" 
                     alt="Product Image"
                     onload="console.log('Image loaded successfully:', this.src)"
                     onerror="console.log('Image failed to load:', this.src); this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="image-error-fallback" style="display: none;">
                  <i class="fas fa-image"></i>
                </div>
              </div>`;
  }

  const maxDisplay = 4;
  const displayImages = validImages.slice(0, maxDisplay);
  const remainingCount = validImages.length - maxDisplay;

  let galleryHTML = '<div class="product-gallery">';

  displayImages.forEach((image, index) => {
    const imageUrl = `${PRODUCT_CONSTANTS.IMAGE_UPLOAD_PATH}${image}`;
    galleryHTML += `
        <div class="gallery-thumbnail" onclick="openImageModal(${productId}, ${index})">
          <img src="${imageUrl}" alt="Product Image ${index + 1}">
          <div class="gallery-overlay">
            <i class="fas fa-search-plus"></i>
          </div>
        </div>
      `;
  });

  if (remainingCount > 0) {
    galleryHTML += `
        <div class="gallery-thumbnail" onclick="openImageModal(${productId}, ${maxDisplay})">
          <div class="bg-light d-flex align-items-center justify-content-center" style="height: 100%;">
            <span class="text-muted">+${remainingCount}</span>
          </div>
          <div class="gallery-count">${validImages.length}</div>
        </div>
      `;
  }

  galleryHTML += "</div>";
  return galleryHTML;
}

/**
 * Initialize price variations functionality
 */
function initializePriceVariations() {
  const addVariationBtn = document.getElementById('addVariation');
  if (addVariationBtn) {
    // Remove existing listener to prevent duplicates if called multiple times
    addVariationBtn.removeEventListener('click', addPriceVariation);
    addVariationBtn.addEventListener('click', addPriceVariation);
  }

  // Use event delegation for remove buttons, attached to document only once if possible
  // But here we'll just attach it safely. 
  // Note: In a modular setup, we might want to attach this only when the form is present.
  // For now, we keep the global delegation but ensure it doesn't conflict.
  if (!window.variationDeleteListenerAttached) {
    document.addEventListener('click', function (e) {
      if (e.target.closest('.remove-variation')) {
        e.target.closest('.variation-row').remove();
      }
    });
    window.variationDeleteListenerAttached = true;
  }
}

/**
 * Add new price variation row
 */
function addPriceVariation() {
  const variationsContainer = document.getElementById('priceVariations');
  const newRow = document.createElement('div');
  newRow.className = 'variation-row row g-2 mb-2';
  newRow.innerHTML = `
      <div class="col-md-3">
        <input type="text" class="form-control variation-quantity" placeholder="e.g., 500g">
      </div>
      <div class="col-md-3">
        <input type="number" class="form-control variation-price" placeholder="Price" step="0.01" min="0">
      </div>
      <div class="col-md-3">
        <input type="number" class="form-control variation-strike-price" placeholder="Strike Price" step="0.01" min="0">
      </div>
      <div class="col-md-3">
        <button type="button" class="btn btn-outline-danger btn-sm remove-variation">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    `;
  variationsContainer.appendChild(newRow);
}

/**
 * Collect all price variations from the form
 */
function collectPriceVariations() {
  const variations = [];
  const variationRows = document.querySelectorAll('.variation-row');

  console.log('Collecting variations from', variationRows.length, 'rows');

  variationRows.forEach((row, index) => {
    const quantityInput = row.querySelector('.variation-quantity');
    const priceInput = row.querySelector('.variation-price');
    const strikePriceInput = row.querySelector('.variation-strike-price');

    if (!quantityInput || !priceInput) {
      console.log('Missing required inputs in row', index);
      return;
    }

    const quantity = quantityInput.value.trim();
    const price = parseFloat(priceInput.value);
    const strikePrice = strikePriceInput ? parseFloat(strikePriceInput.value) : null;

    console.log('Row', index, ':', { quantity, price, strikePrice });

    if (quantity && !isNaN(price) && price > 0) {
      const variation = {
        quantity: quantity,
        amount: price
      };

      if (strikePrice && !isNaN(strikePrice) && strikePrice > 0) {
        variation.strike_amount = strikePrice;
      }

      variations.push(variation);
      console.log('Added variation:', variation);
    } else {
      console.log('Skipping row', index, 'due to invalid data');
    }
  });

  console.log('Final variations array:', variations);
  return variations;
}

/**
 * Reset price variations to default state
 */
function resetPriceVariations() {
  const variationsContainer = document.getElementById('priceVariations');
  variationsContainer.innerHTML = `
      <div class="variation-row row g-2 mb-2">
        <div class="col-md-3">
          <input type="text" class="form-control variation-quantity" placeholder="e.g., 500g">
        </div>
        <div class="col-md-3">
          <input type="number" class="form-control variation-price" placeholder="Price" step="0.01" min="0">
        </div>
        <div class="col-md-3">
          <input type="number" class="form-control variation-strike-price" placeholder="Strike Price" step="0.01" min="0">
        </div>
        <div class="col-md-3">
          <button type="button" class="btn btn-outline-danger btn-sm remove-variation">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      </div>
    `;
}

/**
 * Load price variations for editing
 */
function loadPriceVariations(variations) {
  if (typeof variations === 'string') {
    try {
      variations = JSON.parse(variations);
    } catch (e) {
      console.error("Failed to parse variations string:", e);
      resetPriceVariations();
      return;
    }
  }

  if (!variations || !Array.isArray(variations) || variations.length === 0) {
    resetPriceVariations();
    return;
  }

  const variationsContainer = document.getElementById('priceVariations');
  variationsContainer.innerHTML = '';

  variations.forEach((variation, index) => {
    const newRow = document.createElement('div');
    newRow.className = 'variation-row row g-2 mb-2';
    newRow.innerHTML = `
          <div class="col-md-3">
            <input type="text" class="form-control variation-quantity" value="${variation.quantity || ''}" placeholder="e.g., 500g">
          </div>
          <div class="col-md-3">
            <input type="number" class="form-control variation-price" value="${variation.amount || ''}" placeholder="Price" step="0.01" min="0">
          </div>
          <div class="col-md-3">
            <input type="number" class="form-control variation-strike-price" value="${variation.strike_amount || ''}" placeholder="Strike Price" step="0.01" min="0">
          </div>
          <div class="col-md-3">
            <button type="button" class="btn btn-outline-danger btn-sm remove-variation">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>
        `;
    variationsContainer.appendChild(newRow);
  });
}

/**
 * Get image files from upload slots
 */
function getImageFiles(containerId = "imageUploadSlots") {
  const container = document.getElementById(containerId);
  if (!container) return [null, null, null, null];

  const slots = container.querySelectorAll(".image-upload-slot");
  const files = [null, null, null, null];

  slots.forEach((slot, index) => {
    const input = slot.querySelector(".image-input");

    const isDeleted = slot.classList.contains("deleted-slot");
    if (isDeleted) {
      // send empty for delete
      files[index] = null;
      return;
    }

    if (input && input.files && input.files[0]) {
      // user uploaded a new file
      files[index] = input.files[0];
    } else {
      // no upload → keep NULL (backend keeps old image)
      files[index] = null;
    }
  });

  return files;
}

/**
 * Get delete flags from upload slots
 */
function getDeleteFlags(containerId = "imageUploadSlots") {
  const container = document.getElementById(containerId);
  if (!container) return ["0", "0", "0", "0"];

  const slots = container.querySelectorAll(".image-upload-slot");
  return Array.from(slots).map(slot =>
    slot.classList.contains("deleted-slot") ? "1" : "0"
  );
}

/**
 * Utility: Wait until a <select> contains an option with given value
 */
function waitForOption(selectEl, value) {
  return new Promise(resolve => {
    let attempts = 0;
    const maxAttempts = 40; // 1 second (40 * 25ms)

    const check = () => {
      attempts++;
      const found = Array.from(selectEl.options).some(opt => opt.value === value);

      if (found) {
        resolve(true);
      } else if (attempts >= maxAttempts) {
        console.warn(`⚠️ Option ${value} not found in select after timeout`);
        resolve(false); // Resolve false instead of hanging
      } else {
        setTimeout(check, 25);
      }
    };
    check();
  });
}


// Export functions to global scope
window.createProductGallery = createProductGallery;
window.initializePriceVariations = initializePriceVariations;
window.addPriceVariation = addPriceVariation;
window.collectPriceVariations = collectPriceVariations;
window.resetPriceVariations = resetPriceVariations;
window.loadPriceVariations = loadPriceVariations;
window.getImageFiles = getImageFiles;
window.getDeleteFlags = getDeleteFlags;
window.waitForOption = waitForOption;

/**
 * Initialize image upload slots
 */
/**
 * Initialize image upload slots
 */
/**
 * Initialize image upload slots
 */
function initializeImageUploadSlots() {
  const container = document.getElementById('imageUploadSlots');
  if (container && container.innerHTML.trim() === '<!-- Image upload slots will be generated here -->') {
    console.log('🖼️ Generating image upload slots...');
    container.innerHTML = ''; // Clear comment

    for (let i = 0; i < 4; i++) {
      const slotHtml = `
            <div class="col-6 col-md-3">
                <div class="image-upload-slot" data-slot="${i}">
                    <div class="image-preview-container">
                        <img src="" class="image-preview" alt="Preview" style="display:none;">
                        <div class="image-placeholder">
                            <i class="fas fa-cloud-upload-alt"></i>
                            <span>Upload Image</span>
                        </div>
                    </div>
                    
                    <div class="image-actions">
                        <button type="button" class="btn btn-danger btn-sm remove-image" style="display:none;" title="Remove">
                            <i class="fas fa-times-circle"></i>
                        </button>
                        <button type="button" class="btn btn-warning btn-sm undo-delete" style="display:none;" title="Undo">
                            <i class="fas fa-undo-alt"></i>
                        </button>
                    </div>
                    
                    <input type="file" class="image-input" accept="image/*" style="display:none">
                </div>
            </div>
          `;
      container.innerHTML += slotHtml;
    }
  }

  document.querySelectorAll('.image-upload-slot').forEach((slot) => {
    // 🛡️ Prevent duplicate event listeners
    if (slot.dataset.listenersAttached) return;

    const input = slot.querySelector('.image-input');
    const preview = slot.querySelector('.image-preview');
    const placeholder = slot.querySelector('.image-placeholder');
    const removeBtn = slot.querySelector('.remove-image');
    const undoBtn = slot.querySelector('.undo-delete');

    if (!input || !preview) return;

    // Handle file selection
    input.addEventListener('change', function (e) {
      if (this.files && this.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
          preview.src = e.target.result;
          preview.style.display = 'block';
          if (placeholder) placeholder.style.display = 'none';

          slot.classList.add('has-image');
          slot.classList.remove('deleted-slot');

          if (removeBtn) removeBtn.style.display = 'block';
          if (undoBtn) undoBtn.style.display = 'none';
        };
        reader.readAsDataURL(this.files[0]);
      }
    });

    // Handle remove
    if (removeBtn) {
      removeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        input.value = ''; // Clear input
        preview.src = '';
        preview.style.display = 'none';
        if (placeholder) placeholder.style.display = 'flex';

        slot.classList.remove('has-image');
        slot.classList.add('deleted-slot');

        removeBtn.style.display = 'none';
        if (undoBtn) undoBtn.style.display = 'none'; // Ensure undo is not shown if we explicitly remove
      });
    }

    // Trigger file input on click
    slot.addEventListener('click', function (e) {
      if (!e.target.closest('.image-actions') && !e.target.closest('.btn')) {
        input.click();
      }
    });

    // Mark as attached
    slot.dataset.listenersAttached = "true";
  });
  console.log('✅ Image upload slots initialized (listeners attached safely)');
}

window.initializeImageUploadSlots = initializeImageUploadSlots;


/**
 * Load images into upload slots for editing
 */
function loadImagesForEdit(images) {
  console.log('🖼️ Loading images for edit:', images);

  // First, ensure slots are generated
  initializeImageUploadSlots();

  const container = document.getElementById('imageUploadSlots');
  if (!container) return;

  const slots = container.querySelectorAll('.image-upload-slot');

  // Reset all slots first
  slots.forEach(slot => {
    const input = slot.querySelector('.image-input');
    const preview = slot.querySelector('.image-preview');
    const placeholder = slot.querySelector('.image-placeholder');
    const removeBtn = slot.querySelector('.remove-image');
    const undoBtn = slot.querySelector('.undo-delete');

    input.value = '';
    preview.src = '';
    preview.style.display = 'none';
    if (placeholder) placeholder.style.display = 'flex';

    slot.classList.remove('has-image', 'deleted-slot');
    if (removeBtn) removeBtn.style.display = 'none';
    if (undoBtn) undoBtn.style.display = 'none';
  });

  // Populate with existing images - STRICT POSITIONAL MAPPING
  images.forEach((image, index) => {
    if (index >= 4) return;

    const slot = slots[index];
    if (!slot) return;

    const preview = slot.querySelector('.image-preview');
    const placeholder = slot.querySelector('.image-placeholder');
    const removeBtn = slot.querySelector('.remove-image');

    if (image && image !== '__EMPTY__' && image !== 'null') {
      const imageUrl = `${PRODUCT_CONSTANTS.IMAGE_UPLOAD_PATH}${image}`;
      preview.src = imageUrl;
      preview.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';

      slot.classList.add('has-image');
      if (removeBtn) removeBtn.style.display = 'block';
    } else {
      // Slot should be empty
      if (preview) {
          preview.src = '';
          preview.style.display = 'none';
      }
      if (placeholder) placeholder.style.display = 'flex';
      slot.classList.remove('has-image');
      if (removeBtn) removeBtn.style.display = 'none';
    }
  });
}

window.loadImagesForEdit = loadImagesForEdit;

/**
 * Load Taste Segments for editing
 */
function loadTasteSegments(segments) {
  const container = document.getElementById("howToUseSegments");
  if (!container) return;

  // Clear existing segments
  container.innerHTML = '';

  // Ensure segments is an array
  const existingSegments = Array.isArray(segments) ? segments : [];

  // Add existing segments
  existingSegments.forEach((seg) => {
    addTasteSegment(seg);
  });

  // Fill up to 4 segments
  const countToAdd = 4 - existingSegments.length;
  if (countToAdd > 0) {
    for (let i = 0; i < countToAdd; i++) {
      addTasteSegment();
    }
  }
}

/**
 * Add a single taste segment (helper)
 */
function addTasteSegment(data = null) {
  const container = document.getElementById("howToUseSegments");
  const div = document.createElement("div");
  div.className = "htu-segment row g-3 mb-3";

  // Store ID if exists
  if (data && data.id) {
    div.dataset.id = data.id;
  }

  const title = data ? data.title : "";
  const desc = data ? data.description : "";

  // Icon preview logic could be added here if backend sends icon URL
  // For now, just inputs

  div.innerHTML = `
        <div class="col-md-4">
            <input type="text" class="form-control htu-title" placeholder="Segment Title" value="${title}">
        </div>
        <div class="col-md-5">
            <textarea class="form-control htu-description" rows="2" placeholder="Segment Description">${desc}</textarea>
        </div>
        <div class="col-md-2">
            <input type="file" class="form-control htu-image" accept="image/*">
            ${data && data.icon ? `<small class="text-muted">Current: ${data.icon}</small>` : ''}
        </div>
        <div class="col-md-1 d-flex align-items-center">
            <button type="button" class="btn btn-outline-danger btn-sm remove-htu-segment">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `;

  container.appendChild(div);

  // Add delete listener
  const removeBtn = div.querySelector(".remove-htu-segment");
  removeBtn.addEventListener("click", function () {
    if (div.dataset.id) {
      // Track deleted ID
      if (!window.deletedTasteSegments) {
        window.deletedTasteSegments = new Set();
      }
      window.deletedTasteSegments.add(div.dataset.id);
      console.log("🗑️ Marked taste segment for deletion:", div.dataset.id);
    }
    div.remove();
  });
}

// Export new functions
window.loadTasteSegments = loadTasteSegments;
window.addTasteSegment = addTasteSegment;

/**
 * Reset image upload slots to default empty state
 */
function resetImageUploadSlots() {
  console.log('🧹 Resetting image upload slots...');
  const container = document.getElementById('imageUploadSlots');
  if (!container) return;

  const slots = container.querySelectorAll('.image-upload-slot');

  slots.forEach(slot => {
    const input = slot.querySelector('.image-input');
    const preview = slot.querySelector('.image-preview');
    const placeholder = slot.querySelector('.image-placeholder');
    const removeBtn = slot.querySelector('.remove-image');
    const undoBtn = slot.querySelector('.undo-delete');

    if (input) input.value = '';

    if (preview) {
      preview.src = '';
      preview.style.display = 'none';
    }

    if (placeholder) {
      placeholder.style.display = 'flex';
    }

    slot.classList.remove('has-image', 'deleted-slot');

    if (removeBtn) removeBtn.style.display = 'none';
    if (undoBtn) undoBtn.style.display = 'none';
  });
}
window.resetImageUploadSlots = resetImageUploadSlots;

