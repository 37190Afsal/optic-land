/**
 * OPTICLAND Admin - Manage Frames CRUD
 */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    window.OpticAdmin.initProductCrudPage({
      table: 'frames',
      storageFolder: 'frames',
      singular: 'Frame',
      plural: 'Frames',
      defaultCategory: 'Men',
      defaultType: 'Full-Rim',
      fallbackImg: '../assets/frames/frame-men.jpg',
      categoryFallbacks: {
        Men: '../assets/frames/frame-men.jpg',
        Women: '../assets/frames/frame-women.jpg',
        Kids: '../assets/frames/frame-kids.jpg',
        Unisex: '../assets/frames/frame-unisex.svg'
      },
      gridId: 'adminFramesGrid',
      paginationId: 'framesPagination',
      searchId: 'framesSearchInput',
      catFilterId: 'framesCategoryFilter',
      statusFilterId: 'framesStatusFilter',
      addBtnId: 'openAddFrameBtn',
      modalId: 'frameModal',
      modalTitleId: 'frameModalTitle',
      closeModalBtnId: 'closeFrameModal',
      cancelModalBtnId: 'cancelFrameModal',
      formId: 'frameForm',
      alertId: 'frameFormAlert',
      saveBtnId: 'saveFrameBtn',
      idInputId: 'frameId',
      existingImgInputId: 'frameExistingImageUrl',
      nameInputId: 'frameName',
      catInputId: 'frameCategory',
      priceInputId: 'framePrice',
      typeInputId: 'frameType',
      activeInputId: 'frameActive',
      descInputId: 'frameDescription',
      fileInputId: 'frameImageFile',
      previewId: 'frameImagePreview'
    });
  });
})();

