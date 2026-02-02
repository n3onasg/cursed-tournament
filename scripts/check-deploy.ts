
import dotenv from 'dotenv';
import 'dotenv/config';

// Load envs from .env.local if not loaded
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const VERCEL_TOKEN = process.env.VERCEL_TOKEN;

if (!VERCEL_TOKEN) {
    console.error('❌ Brak VERCEL_TOKEN w zmiennych środowiskowych.');
    process.exit(1);
}

async function checkDeployment() {
    console.log('🔍 Sprawdzam status ostatniego deploymentu na Vercel...');

    const MAX_RETRIES = 12; // 12 * 10s = 120s
    let attempt = 0;

    while (attempt < MAX_RETRIES) {
        attempt++;
        try {
            const response = await fetch('https://api.vercel.com/v6/deployments?limit=1', {
                headers: {
                    'Authorization': `Bearer ${VERCEL_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                console.error(`❌ Błąd API Vercel: ${response.status} ${response.statusText}`);
                const text = await response.text();
                console.error(text);
                process.exit(1);
            }

            const data = await response.json();

            if (!data.deployments || data.deployments.length === 0) {
                console.error('❌ Nie znaleziono żadnych deploymentów.');
                process.exit(1);
            }

            const deploy = data.deployments[0];
            const status = deploy.state; // READY, BUILDING, ERROR, CANCELED, QUEUED
            const created = new Date(deploy.created).toLocaleString();

            console.log(`[Próba ${attempt}/${MAX_RETRIES}] Ostatni deploy (${deploy.name}): ${status} (Utworzono: ${created})`);

            if (status === 'READY') {
                console.log('✅ Deployment zakończony sukcesem!');
                console.log(`🔗 URL: https://${deploy.url}`);
                process.exit(0);
            } else if (status === 'ERROR' || status === 'CANCELED') {
                console.error('❌ Deployment zakończył się błędem!');
                console.error('🚨 Sprawdź logi na Vercel Dashboard.');
                process.exit(1);
            }

            // Jeśli BUILDING lub QUEUED - czekamy
            if (attempt < MAX_RETRIES) {
                await new Promise(resolve => setTimeout(resolve, 10000)); // Czekaj 10s
            }

        } catch (error) {
            console.error('❌ Błąd połączenia:', error);
            await new Promise(resolve => setTimeout(resolve, 10000));
        }
    }

    console.warn('⚠️ Przekroczono czas oczekiwania (120s). Sprawdź Vercel ręcznie.');
    process.exit(0);
}

checkDeployment();
