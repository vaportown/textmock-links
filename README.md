# Textmock Links

Turn one script into two editable text message mockups. Pick a phone to see the conversation from that person's side. Their messages appear on the right, and the other person's name appears at the top.

**[Open Kit’s phone](https://textmock.com/s?ref=textmock-links-v1&utm_source=github&utm_medium=referral&utm_campaign=textmock-links-v1&utm_content=kit#1.dVDBSgNBDP2VkPNQUFvBuYjgyauCh-JhOpN1x51syk7WdSkFf8Pf80ucKUiL2NtLXt57SXb4jvbaYHBDh7ZxKZPB3jGhxQdBgz6JLwze2OVFKZlydq-U0a53GEMhuLabQbhiKljpQwu-jwFmGaEhCqAtgXd6i3vzK7s8ygrLR-HTFD0t4LmdT8ev_k95LMZvY1aYXOpKEBOogOuBeKszbGRKixOX5bnQu9xBSwO4jYx6WFe01n8NVmfX-P78yhDIp9jXgwW8MFOvRf1icKBtivVthxfvfwA)** &nbsp; · &nbsp; **[Open Jo’s phone](https://textmock.com/s?ref=textmock-links-v1&utm_source=github&utm_medium=referral&utm_campaign=textmock-links-v1&utm_content=jo#1.fZDBSgNBDIZfJeQ8FKptoXMRwZtHBQ_Fw3Qm64472Sk7WbdLKfgavp5PYragFlFv-fPPlz-TA76gXRkMrmvQVi4VMtg6JrR4GwUN-pS9Wri2i7lKplLcExW0mwPGoAZP7arLrLXUxKqE9qLqJgYYcw8VUQC1wDu5wqP5BC--QQ38wu6H6GkGD_V4_vjyr5Q7HfzcF4HBpUaDmEAyuBaIdzLCNg9pdjZn8XvodWmgpg7cNvdyWjbLpH_iy3_WeH99KxDIp9hOH87gMzO1ovyjwY52KU6HO135-AE)**

![Kit and Jo compare notes on a cat who has already eaten twice. The same five messages swap sides between the two phones.](https://raw.githubusercontent.com/vaportown/textmock-links/main/examples/both-views.png)

Choose **Make a Copy** in the preview to change a line. Choose **Save Image** to save a PNG, or **Make Video** to play the conversation as a text story. On a phone, open the menu to find these actions. Previewing either link leaves saved conversations alone.

## Make your own links

Use Node.js 24 or newer. [Download the source ZIP](https://github.com/vaportown/textmock-links/archive/refs/heads/main.zip) and open its extracted folder in a terminal, or clone the repository. No dependencies or API key are required.

```sh
git clone https://github.com/vaportown/textmock-links.git
cd textmock-links
node cli.mjs --demo
```

The command prints two links. To change the story, edit `examples/story.txt` or save this as `scene.txt` in the folder.

```text
Jo: What are you doing?
Kit: Negotiating with the cat.
Jo: How's that going?
Kit: I no longer own the chair.
```

```sh
node cli.mjs scene.txt
node cli.mjs --as Kit --dark --clock 10:15 scene.txt
```

The second command prints only Kit’s link. Use `--json` to get both views as an array of objects with `reader`, `contact` and `url`. Use `-` to read from standard input.

```sh
node cli.mjs --json - < examples/story.json
```

Write one message per line. The first colon separates the speaker from the message. Blank lines are fine. If a name contains a colon, a script begins with `[` or `{`, or a message spans several lines, use [JSON](https://github.com/vaportown/textmock-links/blob/main/examples/story.json). Give each person at least one line. Spelling and capitalization matter.

## Use JavaScript or TypeScript

Install the versioned archive from [GitHub Releases](https://github.com/vaportown/textmock-links/releases). It includes TypeScript declarations and the `textmock-links` command.

```sh
npm install https://github.com/vaportown/textmock-links/releases/download/v1.0.0/textmock-links.tgz
npx --no-install textmock-links --demo
```

In an ES module, call `twoSides` with a string or an array of messages.

```js
import { twoSides } from "@vaportown/textmock-links";

const [jo, kit] = twoSides([
  { by: "Jo", text: "What are you doing?" },
  { by: "Kit", text: "Negotiating with the cat." }
], { dark: true });

console.log(jo.url);
```

The first speaker gets the first view. `jo.contact` is `"Kit"`. To check a script’s structure without generating links, call `parseScript(text)`. For a single perspective, `encodeLink({ name: "Jo", messages: [{ from: "me", text: "Hello!" }] })` takes a contact name and messages from `"me"` or `"them"`. See [the TypeScript example](https://github.com/vaportown/textmock-links/blob/main/examples/story.ts).

## What leaves my computer?

The command and library create links locally. They make no requests and add no tracking parameters to generated links. Opening a link loads [Textmock](https://textmock.com). The conversation travels in the part after `#`, which the browser leaves out of the initial request. **Anyone with the full link can read it.** It can remain in terminal output, clipboard history and browser history. Use fictional dialogue or material you have permission to share.

The two example links above include campaign labels so Textmock can measure how often visitors try the demo. See [Textmock’s privacy policy](https://textmock.com/privacy).

## Limits and exports

A script can contain up to 120 messages. Each name can use 60 UTF-16 code units and each message 4,000. The input limit is 4,000,000 bytes. The conversation must fit in 180,000 bytes before compression. If a long link is cut off in transit, try a shorter scene.

[Textmock’s web editor](https://textmock.com/pricing) keeps one conversation in the browser for free and adds a badge to exports. Pro keeps more conversations and removes the badge. You can preview both views without subscribing. For images, attachments or groups, see [the browser API](https://textmock.com/docs/agents).

## Development and license

Run `npm run check` with Node.js 24 and npm to test the library, CLI and an offline install of the packed archive.

This project is [MIT licensed](LICENSE). It includes [Textmock’s public link encoder](https://textmock.com/integrations/textmock-link.mjs). The hosted Textmock editor is a separate product.
