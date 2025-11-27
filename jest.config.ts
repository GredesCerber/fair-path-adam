import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/packages', '<rootDir>/apps'],
  moduleNameMapper: {
    '^@fairpath/shared/(.*)$': '<rootDir>/packages/shared/src/$1',
    '^@fairpath/shared$': '<rootDir>/packages/shared/src/index.ts',
    '^@fairpath/game-engine$': '<rootDir>/packages/game-engine/src/index.ts',
    '^@fairpath/game-engine/(.*)$': '<rootDir>/packages/game-engine/src/$1',
    '^@fairpath/ui$': '<rootDir>/packages/ui/src/index.ts',
    '^@fairpath/ui/(.*)$': '<rootDir>/packages/ui/src/$1',
  },
  collectCoverageFrom: [
    'packages/**/*.ts',
    'apps/**/*.ts',
    'apps/**/*.tsx',
    '!**/node_modules/**',
    '!**/dist/**',
  ],
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.*/dist/'],
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      { tsconfig: '<rootDir>/tsconfig.jest.json' },
    ],
  },
};

export default config;
