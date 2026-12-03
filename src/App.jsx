import { useMemo, useState } from 'react';
import Layout from './components/Layout';
import DashboardPage from './components/DashboardPage';
import LocationsPage from './components/LocationsPage';
import ProductsPage from './components/ProductsPage';
import SupplyPage from './components/SupplyPage';
import DemandPage from './components/DemandPage';
import IntelligencePage from './components/IntelligencePage';
import ConfirmModal from './components/ConfirmModal';
import {
  generateId,
  loadAppData,
  resetToDemoData,
  writeStorageItem,
} from './utils/storage';
import { runMatchingEngine } from './utils/matchingEngine';

export default function App() {
  const [initialData] = useState(() => loadAppData());

  const [locations, setLocations] = useState(initialData.locations);
  const [products, setProducts] = useState(initialData.products);
  const [supplies, setSupplies] = useState(initialData.supplies);
  const [demands, setDemands] = useState(initialData.demands);
  const [transportSettings, setTransportSettings] = useState(
    initialData.transportSettings
  );

  const [activeTab, setActiveTab] = useState('dashboard');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const saveLocations = (next) => {
    setLocations(next);
    writeStorageItem('locations', next);
  };

  const saveProducts = (next) => {
    setProducts(next);
    writeStorageItem('products', next);
  };

  const saveSupplies = (next) => {
    setSupplies(next);
    writeStorageItem('supplies', next);
  };

  const saveDemands = (next) => {
    setDemands(next);
    writeStorageItem('demands', next);
  };

  const saveTransportSettings = (next) => {
    setTransportSettings(next);
    writeStorageItem('transportSettings', next);
  };

  // Run the Intelligence & Matching Engine automatically whenever any dataset changes
  const engineResult = useMemo(
    () =>
      runMatchingEngine({
        locations,
        products,
        supplies,
        demands,
        transportSettings,
      }),
    [locations, products, supplies, demands, transportSettings]
  );

  // Execute a recommended transfer: deduct from source supplies & add to destination supplies
  const handleExecuteTransfer = (rec) => {
    let remainingToDeduct = rec.transferQty;

    const updatedSupplies = supplies.map((sup) => {
      if (
        remainingToDeduct > 0 &&
        sup.locationId === rec.sourceLocation.id &&
        sup.productId === rec.product.id
      ) {
        const net =
          (Number(sup.availableQty) || 0) - (Number(sup.reservedQty) || 0);
        if (net > 0) {
          const take = Math.min(net, remainingToDeduct);
          remainingToDeduct -= take;
          return {
            ...sup,
            availableQty: Math.max(0, Number(sup.availableQty) - take),
          };
        }
      }
      return sup;
    });

    const today = new Date().toISOString().slice(0, 10);
    const inboundSupply = {
      id: generateId('sup'),
      locationId: rec.destinationLocation.id,
      productId: rec.product.id,
      availableQty: rec.transferQty,
      reservedQty: 0,
      date: today,
      expiryDate: '',
      notes: `Redistributed from ${rec.sourceLocation.name} (${rec.distanceKm} km)`,
    };

    saveSupplies([inboundSupply, ...updatedSupplies]);
  };

  const handleConfirmReset = () => {
    const fresh = resetToDemoData();
    setLocations(fresh.locations);
    setProducts(fresh.products);
    setSupplies(fresh.supplies);
    setDemands(fresh.demands);
    setTransportSettings(fresh.transportSettings);
    setResetModalOpen(false);
  };

  return (
    <>
      <Layout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        kpis={engineResult.kpis}
        onRequestReset={() => setResetModalOpen(true)}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            engineResult={engineResult}
            demands={demands}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'locations' && (
          <LocationsPage
            locations={locations}
            onSaveLocations={saveLocations}
          />
        )}

        {activeTab === 'products' && (
          <ProductsPage products={products} onSaveProducts={saveProducts} />
        )}

        {activeTab === 'supply' && (
          <SupplyPage
            supplies={supplies}
            locations={locations}
            products={products}
            onSaveSupplies={saveSupplies}
          />
        )}

        {activeTab === 'demand' && (
          <DemandPage
            demands={demands}
            locations={locations}
            products={products}
            onSaveDemands={saveDemands}
          />
        )}

        {activeTab === 'intelligence' && (
          <IntelligencePage
            engineResult={engineResult}
            transportSettings={transportSettings}
            onUpdateTransportSettings={saveTransportSettings}
            onExecuteTransfer={handleExecuteTransfer}
          />
        )}
      </Layout>

      <ConfirmModal
        open={resetModalOpen}
        title="Reset to Demo Dataset?"
        message="This will restore the default locations, products, supply, demand, and transport cost settings in Local Storage. Any custom changes will be replaced."
        confirmLabel="Reset Data"
        confirmVariant="primary"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </>
  );
}
