# The Bray website

This is the website of the [Bray programming language](https://github.com/bray-language/bray), at
[bray-language.github.io](https://bray-language.github.io). It holds the design, the landing page and the code that
builds the site.

The guides, the specification and the tool references are in the
[Bray repository](https://github.com/bray-language/bray/tree/develop/docs), and the site gets them from there. If you want
to change one of those pages, that's the place to do it.

## Run it on your computer

You need Node.js 22.23.4 or newer, and a checkout of the Bray repository next to this one:

```bash
git clone https://github.com/bray-language/bray.git
git clone https://github.com/bray-language/bray-language.github.io.git
cd bray-language.github.io
npm ci
npm run import -- ../bray
npm run dev
```

The site is at `http://localhost:4321`, and it updates when you change a file. Import the docs again after you change them
in the Bray repository.

The search only works in the finished site. This builds it, checks every link in it, and shows it:

```bash
npm run build
npm run preview
```

## The program on the landing page

`src/cart.bray` is a real program, and `src/cart.mjs` knows what Bray says about it. After a change to either of them, or
to Bray's error messages, compare the two with an installed Bray:

```bash
npm run check-program -- path/to/bray
```

## How it gets online

Changes go to `develop` through a pull request. Every change there, and every night, GitHub builds the site with the newest
docs and publishes it. Until Bray's first release, every page asks search engines to leave it out.

## License

The code of this website is under the [GNU Affero General Public License](LICENSE), version 3, like Bray itself. The fonts
and packages have licenses of their own, and the website lists them.

The logo and the text of the landing page are not open source. Please don't use them for your own project.
