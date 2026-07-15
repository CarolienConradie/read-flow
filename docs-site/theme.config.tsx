import React from 'react';

const config = {
  logo: <span style={{ fontWeight: 700 }}>📖 ReadFlow Docs</span>,
  project: {
    link: 'https://github.com/CarolienConradie/read-flow',
  },
  docsRepositoryBase: 'https://github.com/CarolienConradie/read-flow/tree/main/docs-site',
  footer: {
    text: 'ReadFlow — read better, remember more.',
  },
  primaryHue: 210,
  useNextSeoProps() {
    return { titleTemplate: '%s – ReadFlow Docs' };
  },
};

export default config;
