import { readdirSync, readFileSync } from 'node:fs';

const directory = new URL('../public/screenshots/', import.meta.url);

function findBox(data, type) {
	for (let offset = 0; offset + 8 <= data.length;) {
		let headerSize = 8;
		let size = data.readUInt32BE(offset);
		if (size === 1 && offset + 16 <= data.length) {
			headerSize = 16;
			size = Number(data.readBigUInt64BE(offset + 8));
		} else if (size === 0) {
			size = data.length - offset;
		}
		if (size < headerSize || size > data.length - offset) return;
		if (data.toString('ascii', offset + 4, offset + 8) === type) {
			return data.subarray(offset + headerSize, offset + size);
		}
		offset += size;
	}
}

for (const name of readdirSync(directory).filter(name => name.endsWith('.avif'))) {
	const data = readFileSync(new URL(name, directory));
	const meta = findBox(data, 'meta');
	const properties = meta && findBox(meta.subarray(4), 'iprp');
	const container = properties && findBox(properties, 'ipco');
	const config = container && findBox(container, 'av1C');
	// Browsers reject AVIF files with an empty AV1 codec configuration record.
	if (!config || config.length < 4 || config[0] !== 0x81) {
		throw new Error(`public/screenshots/${name} has no valid AV1 codec configuration. Remux it with FFmpeg using -c:v copy -bsf:v extract_extradata.`);
	}
}
