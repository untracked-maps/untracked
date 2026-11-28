import type { District, DistrictSheet } from '../../domain/open-district';

const districtShownOf = (sheet: DistrictSheet): District | undefined => (sheet.status === 'open' ? sheet.district : undefined);

export { districtShownOf };
