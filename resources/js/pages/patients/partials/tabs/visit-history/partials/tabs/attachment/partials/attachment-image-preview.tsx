import { initLightboxJS, ItemLightbox } from 'lightbox.js-react';

type Props = {
  fileUrl: string;
  fileName: string;
  onClose: () => void;
  onError: () => void;
};

const licenseKey = import.meta.env.VITE_LIGHTBOX_LICENSE_KEY;
const licensePlan = import.meta.env.VITE_LIGHTBOX_LICENSE_PLAN;

if (licenseKey && (licensePlan === 'individual' || licensePlan === 'team')) {
  initLightboxJS(licenseKey, licensePlan);
}

const AttachmentImagePreview = ({ fileUrl, fileName, onClose, onError }: Props) => (
  <ItemLightbox
    open
    item={{ type: 'image', src: fileUrl, alt: fileName, caption: fileName }}
    onClose={onClose}
    onError={onError}
    modalClose="clickOutside"
  />
);

export default AttachmentImagePreview;
