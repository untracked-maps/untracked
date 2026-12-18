import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
import { type Checked, checked, refused, written } from './typed-lines';

const COUNTRY = 'FR';

const checkedPhone = (text: string): Checked<string> => {
  if (written(text) === '') {
    return refused('empty');
  }
  const phone = parsePhoneNumberFromString(text, COUNTRY);
  return phone?.isPossible() === true ? checked(phone.formatInternational()) : refused('phone');
};

export { checkedPhone };
