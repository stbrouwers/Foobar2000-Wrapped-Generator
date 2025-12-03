# 🎵 Foobar2000 Playback Statistics Wrapped Generator



## Prerequisites

You need **Node.js** installed on your computer.
0. **Install dependencies:**
    ```bash
    npm install
    ```

1.  **Export your Playback Statistics:**
    * In Foobar2000, go to `Library` > `Playback Statistics` > `Export Statistics`.
    * Save the file as an **XML** file (e.g., `stats.xml`).
2.  **Locate your Library Database:**
    * Go to your Foobar2000 profile folder (usually `%appdata%\foobar2000\library\`).
    * Find the `content.sqlite` file inside the hashed folders.

## Usage

1.  **Prepare the Input:**
    Create a folder named `input` in the project root.
    Copy your `stats.xml` and `content.sqlite` files into it.

    ```text
    /foobar-wrapped
      ├── input/
      │   ├── stats.xml
      │   └── content.sqlite
      ├── src/
      ├── index.js
      └── ...
    ```

2.  **Run the Script:**
    ```bash
    node index.js
    ```

3.  **View the Report:**
    Go to the newly created `output` folder and open the HTML file (e.g., `stats_wrapped.html`) in your browser.

## Configuration

You can customize paths and settings in `src/config.js`:

```javascript
export const CONFIG = {
    INPUT_DIR: './input',
    OUTPUT_DIR: './output',
    IMG_DIR: './output/images',
    // Add filenames here if you use specific names for cover art
    COVER_NAMES: ['folder.jpg', 'cover.jpg', 'artist.jpg', 'front.jpg']
};