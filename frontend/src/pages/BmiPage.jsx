import { useState } from 'react'

export default function BmiPage() {
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function handleCalculate(event) {
    event.preventDefault()
    setError('')

    const weightKg = Number(weight)
    const heightCm = Number(height)
    if (!Number.isFinite(weightKg) || weightKg <= 0
      || !Number.isFinite(heightCm) || heightCm <= 0) {
      setResult(null)
      setError('Berat dan tinggi harus diisi dengan angka lebih dari 0.')
      return
    }

    const heightM = heightCm / 100
    const bmi = weightKg / (heightM * heightM)
    if (!Number.isFinite(bmi)) {
      setResult(null)
      setError('Berat atau tinggi yang dimasukkan terlalu besar.')
      return
    }

    let category
    let categoryKey
    if (bmi < 18.5) {
      category = 'Berat badan kurang'
      categoryKey = 'underweight'
    } else if (bmi < 25) {
      category = 'Normal'
      categoryKey = 'normal'
    } else if (bmi < 30) {
      category = 'Berat badan berlebih'
      categoryKey = 'overweight'
    } else {
      category = 'Obesitas'
      categoryKey = 'obese'
    }

    setResult({
      bmi,
      category,
      categoryKey,
      minWeight: 18.5 * heightM * heightM,
      maxWeight: 24.9 * heightM * heightM,
    })
  }

  return (
    <section className="gy-bmi-page" aria-labelledby="bmi-title">
      <div className="gy-bmi-heading">
        <p className="gy-bmi-eyebrow">BODY MASS INDEX</p>
        <h2 id="bmi-title">Kalkulator BMI</h2>
        <p>
          Hitung indeks massa tubuh untuk melihat kategori berat badan berdasarkan tinggi badan.
        </p>
      </div>

      <div className="gy-bmi-layout">
        <form className="gy-bmi-form" onSubmit={handleCalculate}>
          <label className="gy-field">
            <span className="gy-label">Berat badan</span>
            <span className="gy-bmi-input-wrap">
              <input
                className="gy-input"
                type="number"
                min="1"
                max="500"
                step="0.1"
                inputMode="decimal"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                placeholder="Contoh: 68"
                required
              />
              <span>kg</span>
            </span>
          </label>
          <label className="gy-field">
            <span className="gy-label">Tinggi badan</span>
            <span className="gy-bmi-input-wrap">
              <input
                className="gy-input"
                type="number"
                min="50"
                max="300"
                step="0.1"
                inputMode="decimal"
                value={height}
                onChange={(event) => setHeight(event.target.value)}
                placeholder="Contoh: 170"
                required
              />
              <span>cm</span>
            </span>
          </label>
          {error && <p className="gy-bmi-error" role="alert">{error}</p>}
          <button className="gy-btn gy-btn--primary gy-btn--full" type="submit">
            Hitung BMI
          </button>

          {result && (
            <div className={`gy-bmi-result gy-bmi-result--${result.categoryKey}`} aria-live="polite">
              <span className="gy-bmi-result-label">Hasil BMI</span>
              <strong>{result.bmi.toFixed(1)}</strong>
              <p>Kategori: <b>{result.category}</b></p>
              <p>
                Kisaran berat dengan BMI normal untuk tinggi ini: {' '}
                <b>{result.minWeight.toFixed(1)}–{result.maxWeight.toFixed(1)} kg</b>
              </p>
            </div>
          )}
        </form>

        <aside className="gy-bmi-info" aria-label="Rumus dan kategori BMI">
          <h3>Rumus menghitung BMI</h3>
          <p className="gy-bmi-formula">
            BMI = berat badan (kg) ÷ tinggi badan (m)²
          </p>
          <p className="gy-bmi-example">
            Contoh: 68 kg ÷ (1,70 m × 1,70 m) = 23,5
          </p>
          <h4>Kategori BMI dewasa</h4>
          <div className="gy-bmi-categories">
            <div><span>&lt; 18,5</span><b>Berat badan kurang</b></div>
            <div><span>18,5–24,9</span><b>Normal</b></div>
            <div><span>25–29,9</span><b>Berat badan berlebih</b></div>
            <div><span>≥ 30</span><b>Obesitas</b></div>
          </div>
        </aside>
      </div>

      <p className="gy-bmi-disclaimer">
        BMI adalah skrining umum untuk orang dewasa, bukan diagnosis medis. Interpretasi anak,
        remaja, dan kondisi tertentu dapat berbeda.
      </p>
    </section>
  )
}
