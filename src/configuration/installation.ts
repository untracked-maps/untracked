const INSTALL_OFFER = 'installOffer';

const INSTALL_OFFER_BEFORE_START: string = `addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); globalThis.${INSTALL_OFFER} = event; });`;

export { INSTALL_OFFER, INSTALL_OFFER_BEFORE_START };
