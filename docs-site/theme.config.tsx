import React from 'react';

const config = {
  logo: <span style={{ fontWeight: 700 }}>📖 ReadFlow Docs</span>,
  project: {
    link: 'https://github.com/CarolienConradie/readflow-app',
  },
  docsRepositoryBase: 'https://github.com/CarolienConradie/readflow-app/tree/main/docs-site',
  footer: {
    text: 'ReadFlow — read better, remember more.',
  },
  primaryHue: 210,
  useNextSeoProps() {
    return { titleTemplate: '%s – ReadFlow Docs' };
  },
};

export default config;
