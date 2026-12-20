
import type { Config } from 'jest';

const config: Config = {
  rootDir: 'src',

  moduleFileExtensions: ['js', 'json', 'ts'],

  testRegex: '.*\\.spec\\.ts$',

  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/../tsconfig.json',
      },
    ],
  },

  collectCoverageFrom: [
    '**/*.service.ts',
    '!**/*.spec.ts',
  ],

  coverageDirectory: '../coverage',

  testEnvironment: 'node',

  clearMocks: true,

  restoreMocks: true,
};

export default config;
