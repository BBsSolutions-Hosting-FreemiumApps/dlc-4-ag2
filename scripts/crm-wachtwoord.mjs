// Maakt een willekeurig CRM-wachtwoord (150 bits) met bijbehorende hash.
// Draai dit zelf, bewaar het wachtwoord in je wachtwoordkluis en zet alleen
// de hash als secret CRM_PASSWORD_HASH in Cloudflare. Zie leads/README.md.
// Kies niet zelf een wachtwoord: de snelle hash is alleen veilig bij een
// lang en willekeurig wachtwoord.
import { createHash, randomInt } from "node:crypto";

const letters = "abcdefghijkmnpqrstuvwxyz23456789";
const password = Array.from({ length: 6 }, () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join("")).join("-");
console.log("Wachtwoord (in je kluis):  ", password);
console.log("Hash (CRM_PASSWORD_HASH):  ", createHash("sha256").update(password).digest("hex"));
