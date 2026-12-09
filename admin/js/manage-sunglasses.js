/**
 * OPTICLAND Admin - Manage Sunglasses CRUD
 */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    window.OpticAdmin.initProductCrudPage({
      table: 'sunglasses',
      storageFolder: 'sunglasses',
      singular: 'Sunglasses',
      plural: 'Sunglasses',
      defaultCategory: 'Aviator',
      defaultType: 'UV400 Polarized',
      fallbackImg: '../assets/sunglasses/sun-aviator.jpg',
      categoryFallbacks: {
        Aviator: '../assets/sunglasses/sun-aviator.jpg',
        Wayfarer: '../assets/sunglasses/sun-wayfarer.svg',
        Round: '../assets/sunglasses/sun-round.svg',
        Square: '../assets/sunglasses/sun-square.svg',
        'Cat-Eye': '../assets/sunglasses/sun-cateye.svg'
      },
      gridId: 'adminSunGrid',
      paginationId: 'sunPagination',
      searchId: 'sunSearchInput',
      catFilterId: 'sunCategoryFilter',
      statusFilterId: 'sunStatusFilter',
      addBtnId: 'openAddSunBtn',
      modalId: 'sunModal',
      modalTitleId: 'sunModalTitle',
      closeModalBtnId: 'closeSunModal',
      cancelModalBtnId: 'cancelSunModal',
      formId: 'sunForm',
      alertId: 'sunFormAlert',
      saveBtnId: 'saveSunBtn',
      idInputId: 'sunId',
      existingImgInputId: 'sunExistingImageUrl',
      nameInputId: 'sunName',
      catInputId: 'sunCategory',
      priceInputId: 'sunPrice',
      typeInputId: 'sunType',
      activeInputId: 'sunActive',
      descInputId: 'sunDescription',
      fileInputId: 'sunImageFile',
      previewId: 'sunImagePreview'
    });
  });
})();

