import m0000 from './20260718172334_slippery_jetstream/migration.sql';

export default {
  journal: {
    entries: [
      {
        idx: 0,
        when: 1784395414000,
        tag: '20260718172334_slippery_jetstream',
        breakpoints: true,
      },
    ],
  },
  migrations: {
    '20260718172334_slippery_jetstream': m0000,
  },
};