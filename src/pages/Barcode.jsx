import React, { useState, useRef, useEffect } from "react";
import MultipleBarcode from "./Barcode/Multiple";
import Excel from "./Barcode/Excel";
import Barcode from "react-barcode";
import html2canvas from "html2canvas";
import { useUser } from "../context/UserContext";
import { IoIosWifi } from "react-icons/io";
import { IoIosBatteryFull } from "react-icons/io";

import { HiBars3 } from "react-icons/hi2";
import { IoRadioButtonOn } from "react-icons/io5";
import { IoIosArrowBack } from "react-icons/io";

import domtoimage from 'dom-to-image';

const localization = {
    English: {
        language: "Language",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choose Identifier",
        generateAuto: "Generate Auto",
        submit: "SUBMIT",
        generateNewBarcode: "GENERATE NEW BARCODE",
        coinsNotEnough: "COINS NOT ENOUGH",
        downloadBarcode: "Download Barcode",
        theme: "Theme",
        dark: "Dark",
        light: "Light",
        deviceInfo: "Device Info",
        cancel: "Cancel",
        ok: "OK"
    },
    Indonesia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Identifier",
        generateAuto: "Generate Otomatis",
        submit: "KIRIM",
        generateNewBarcode: "GENERATE BARCODE BARU",
        coinsNotEnough: "KOIN TIDAK CUKUP",
        downloadBarcode: "Unduh Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Terang",
        deviceInfo: "Info Perangkat",
        cancel: "Batal",
        ok: "OK"
    },
    Thailand: {
        language: "ภาษา",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "เลือกตัวระบุ",
        generateAuto: "สร้างอัตโนมัติ",
        submit: "ส่ง",
        generateNewBarcode: "สร้างบาร์โค้ดใหม่",
        coinsNotEnough: "เหรียญไม่เพียงพอ",
        downloadBarcode: "ดาวน์โหลดบาร์โค้ด",
        theme: "ธีม",
        dark: "มืด",
        light: "สว่าง",
        deviceInfo: "ข้อมูลอุปกรณ์",
        cancel: "ยกเลิก",
        ok: "ตกลง"
    },
    Malaysia: {
        language: "Bahasa",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Pilih Pengecam",
        generateAuto: "Jana Automatik",
        submit: "HANTAR",
        generateNewBarcode: "JANA BARCODE BARU",
        coinsNotEnough: "SYILING TAK MENCUKUPI",
        downloadBarcode: "Muat Turun Barcode",
        theme: "Tema",
        dark: "Gelap",
        light: "Cerah",
        deviceInfo: "Maklumat Peranti",
        cancel: "Batal",
        ok: "OK"
    },
    Korea: {
        language: "언어",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "식별자 선택",
        generateAuto: "자동 생성",
        submit: "제출",
        generateNewBarcode: "새 바코드 생성",
        coinsNotEnough: "코인 부족",
        downloadBarcode: "바코드 다운로드",
        theme: "테마",
        dark: "어두운 모드",
        light: "밝은 모드",
        deviceInfo: "장치 정보",
        cancel: "취소",
        ok: "확인"
    },
    China: {
        language: "语言",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "选择标识符",
        generateAuto: "自动生成",
        submit: "提交",
        generateNewBarcode: "生成新条形码",
        coinsNotEnough: "硬币不足",
        downloadBarcode: "下载条形码",
        theme: "主题",
        dark: "深色",
        light: "浅色",
        deviceInfo: "设备信息",
        cancel: "取消",
        ok: "确定"
    },
    Vietnam: {
        language: "Ngôn ngữ",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Chọn định danh",
        generateAuto: "Tạo tự động",
        submit: "GỬI",
        generateNewBarcode: "TẠO MÃ VẠCH MỚI",
        coinsNotEnough: "KHÔNG ĐỦ TIỀN XU",
        downloadBarcode: "Tải xuống mã vạch",
        theme: "Chủ đề",
        dark: "Tối",
        light: "Sáng",
        deviceInfo: "Thông tin thiết bị",
        cancel: "Hủy",
        ok: "Đồng ý"
    },
    Spain: {
        language: "Idioma",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Elegir identificador",
        generateAuto: "Generar automáticamente",
        submit: "ENVIAR",
        generateNewBarcode: "GENERAR NUEVO CÓDIGO DE BARRAS",
        coinsNotEnough: "MONEDAS INSUFICIENTES",
        downloadBarcode: "Descargar código de barras",
        theme: "Tema",
        dark: "Oscuro",
        light: "Claro",
        deviceInfo: "Información del dispositivo",
        cancel: "Cancelar",
        ok: "Aceptar"
    },
    France: {
        language: "Langue",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Choisir l'identifiant",
        generateAuto: "Générer automatiquement",
        submit: "ENVOYER",
        generateNewBarcode: "GÉNÉRER UN NOUVEAU CODE-BARRES",
        coinsNotEnough: "PIÈCES INSUFFISANTES",
        downloadBarcode: "Télécharger le code-barres",
        theme: "Thème",
        dark: "Sombre",
        light: "Clair",
        deviceInfo: "Informations de l'appareil",
        cancel: "Annuler",
        ok: "OK"
    },
    Norway: {
        language: "Språk",
        imei: "IMEI",
        imei2: "IMEI2",
        chooseIdentifier: "Velg identifikator",
        generateAuto: "Generer automatisk",
        submit: "SEND",
        generateNewBarcode: "GENERER NY STREKKODE",
        coinsNotEnough: "IKKE NOK MYNTER",
        downloadBarcode: "Last ned strekkode",
        theme: "Tema",
        dark: "Mørk",
        light: "Lys",
        deviceInfo: "Enhetsinformasjon",
        cancel: "Avbryt",
        ok: "OK"
    }
};

const BarcodeGenerator = () => {
    const { coins, useCoin, fetchCoins } = useUser();
    const languages = ["English", "Indonesia", "Thailand", "Malaysia", "Korea", "China", "Vietnam", "Spain", "France", "Norway"];
    const [language, setLanguage] = useState("English");
    const [imei, setImei] = useState("");
    const [imei2, setImei2] = useState("");
    const [selectedIdentifier, setSelectedIdentifier] = useState(""); // "eid" or "sn"
    const [eid, setEid] = useState("");
    const [sn, setSn] = useState("");
    const [view, setView] = useState("single");
    const [generatedBarcode, setGeneratedBarcode] = useState(false);
    const [displayTheme, setDisplayTheme] = useState("dark");
    const [error, setError] = useState("");
    const [currentTime, setCurrentTime] = useState(new Date());

    const randomHour = Math.floor(Math.random() * 12) + 1;
    const randomMinute = Math.floor(Math.random() * 60);
    const staticTime = `${randomHour.toString().padStart(2, '0')}:${randomMinute.toString().padStart(2, '0')}`;

    // Add a new state for storing the static time for each barcode
    const [barcodeStaticTime, setBarcodeStaticTime] = useState("");

// In the handleSubmit function, generate a new random time when creating a barcode

    
    // Store the current barcode data separately from form inputs
    const [barcodeData, setBarcodeData] = useState({
        imei: "",
        imei2: "",
        eid: "",
        sn: "",
        meid: ""
    });
    
    const barcodeContainerRef = useRef(null);

    // Update time every second
    // useEffect(() => {
    //     const timer = setInterval(() => {
    //         setCurrentTime(new Date());
    //     }, 1000);
        
    //     return () => {
    //         clearInterval(timer);
    //     };
    // }, []);

    // Clear the other identifier when one is selected
    useEffect(() => {
        if (selectedIdentifier === "eid") {
            setSn("");
        } else if (selectedIdentifier === "sn") {
            setEid("");
        }
    }, [selectedIdentifier]);

    const generateEID = () => {
        // Make sure EID starts with 890490320050088826000 as specified
        const eidPrefix = "890490320050088826000";
        // Generate the remaining random digits (total should be 32)
        const randomSuffix = Array.from({ length: 32 - eidPrefix.length }, () => 
            Math.floor(Math.random() * 10)).join("");
        setEid(eidPrefix + randomSuffix);
        setSelectedIdentifier("eid");
    };

    const generateSN = () => {
        const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let randomSN = "";
        for (let i = 0; i < 12; i++) {
            randomSN += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        setSn(randomSN);
        setSelectedIdentifier("sn");
    };

    const deriveMEIDFromIMEI = (imeiValue) => {
        // MEID is typically the first 14 digits of the IMEI (excluding the check digit)
        return imeiValue && imeiValue.length >= 14 ? imeiValue.substring(0, 14) : "";
    };

    const downloadBarcode = () => {
        if (!barcodeContainerRef.current) return;
        
        // Save the original styles
        const originalStyles = window.getComputedStyle(barcodeContainerRef.current);
        const originalPosition = originalStyles.position;
        const originalTransform = originalStyles.transform;
        
        // Step 1: Apply modifications for better capture
        barcodeContainerRef.current.style.position = 'relative';
        barcodeContainerRef.current.style.transform = 'none';
        
        // Step 2: Create a higher resolution scale factor (2x or 3x)
        const scale = 3; // Increase to 3x resolution
        
        // Step 3: Configure high-quality options for dom-to-image
        const options = {
            quality: 1.0,
            height: barcodeContainerRef.current.offsetHeight * scale,
            width: barcodeContainerRef.current.offsetWidth * scale,
            style: {
                'transform': 'scale(' + scale + ')',
                'transform-origin': 'top left'
            }
        };
        
        // Step 4: Use the enhanced options with dom-to-image
        domtoimage.toPng(barcodeContainerRef.current, options)
            .then(function (dataUrl) {
                // Step 5: Restore original styles
                barcodeContainerRef.current.style.position = originalPosition;
                barcodeContainerRef.current.style.transform = originalTransform;
                
                // Step 6: Create the download link
                const link = document.createElement('a');
                link.download = `barcode_${barcodeData.imei || "unknown"}_${displayTheme}_HD.png`;
                link.href = dataUrl;
                link.click();
            })
            .catch(function (error) {
                console.error('Error generating image:', error);
                
                // Step 7: Fallback to html2canvas with improved settings if dom-to-image fails
                html2canvas(barcodeContainerRef.current, {
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: displayTheme === "dark" ? "#000000" : "#FFFFFF",
                    scale: scale, // Use the same scale factor for html2canvas
                    logging: false,
                    removeContainer: false
                }).then(canvas => {
                    // Step 8: Create download link from canvas
                    const link = document.createElement('a');
                    link.download = `barcode_${barcodeData.imei || "unknown"}_${displayTheme}_HD.png`;
                    link.href = canvas.toDataURL('image/png', 1.0); // Use maximum quality
                    link.click();
                });
                
                // Step 9: Restore original styles
                barcodeContainerRef.current.style.position = originalPosition;
                barcodeContainerRef.current.style.transform = originalTransform;
            });
    };

    const handleSubmit = async () => {
        // Reset error state
        setError("");
        
        // Check if user has enough coins
        if (coins <= 0) {
            setError("Not enough credits. Top up your credits and try again.");
            return;
        }
        
        if (imei.length !== 15 || (imei2 && imei2.length !== 15)) {
            alert("IMEI dan IMEI2 harus 15 digit!");
            return;
        }
    
        // Check if either EID or SN is selected
        if (!selectedIdentifier) {
            alert("Choose either EID or SN.");
            return;
        }
        
        // Use a coin
        const result = await useCoin();
        if (!result.success) {
            setError(result.message || "Could not use a credit.");
            return;
        }
        
        // Calculate MEID from IMEI
        const meidValue = deriveMEIDFromIMEI(imei);
        
        // Generate a new random time for this barcode
        const newRandomHour = Math.floor(Math.random() * 12) + 1;
        const newRandomMinute = Math.floor(Math.random() * 60);
        const newStaticTime = `${newRandomHour.toString().padStart(2, '0')}:${newRandomMinute.toString().padStart(2, '0')}`;
        setBarcodeStaticTime(newStaticTime);
        
        // Save the current form values to barcodeData
        setBarcodeData({
            imei,
            imei2,
            eid: selectedIdentifier === "eid" ? eid : "",
            sn: selectedIdentifier === "sn" ? sn : "",
            meid: meidValue
        });
        
        // Refresh the coins after successful generation
        fetchCoins();
        
        // Set generatedBarcode to true
        setGeneratedBarcode(true);
    };

    // Reset form to generate a new barcode
    const resetForm = () => {
        setGeneratedBarcode(false);
    };

    // Format time to HH:MM
    const formatTime = (date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    // Phone Frame Component for barcode display
    const PhoneFrameDisplay = () => {
        const isDarkMode = displayTheme === "dark";
        const showAndroidFrame = selectedIdentifier === "sn";
        
        // Android frame styling (based on the image) with dark/light mode support
        if (showAndroidFrame) {
            return (
                <div className="max-w-md mx-auto">
                    {/* Android phone frame */}
                    <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-100'} rounded-sm overflow-hidden border-6 p-6 ${isDarkMode ? 'border-black' : 'border-gray-300'} relative shadow-xl`}>
                        
                        {/* Device Info content */}
                        <div className={`${isDarkMode ? 'bg-zinc-800' : 'bg-gray-200'} mt-40 ${isDarkMode ? 'text-white' : 'text-black'} px-4 pb-4 pt-4 flex flex-col rounded-xl`}>
                            <h1 className="text-xl font-bold">IMEI(MEID) and S/N</h1>
                            
                            <div className="mb-2 flex flex-col">
                                <p className="text-md mb-1">IMEI1</p>
                                <p className="text-md mb-0">{barcodeData.imei} / 01</p>
                                <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-0 w-full`}>
                                    <div className="bg-white px-14  w-full h-[65px] flex items-center overflow-hidden">
                                        <Barcode value={barcodeData.imei} format="CODE128" width={1.8}  height={67} displayValue={false}  />
                                    </div>
                                </div>
                            </div>
                            
                            {barcodeData.imei2 && (
                                <div className="mb-0 flex flex-col">
                                    <p className="text-md mb-1">IMEI2</p>
                                    <p className="text-md mb-0">{barcodeData.imei2} / 01</p>
                                    <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                        <div className="bg-white px-[3.3rem] w-full h-[65px] flex items-center overflow-hidden">
                                            <div className="">
                                                <Barcode value={barcodeData.imei2} format="CODE128" width={1.8} height={67} displayValue={false} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {barcodeData.sn && (
                                <div className="mb-0 flex flex-col">
                                    <p className="text-md mb-1">SN</p>
                                    <p className="text-md mb-3">{barcodeData.sn}</p>
                                    <div className={`${isDarkMode ? 'bg-black' : 'bg-gray-300'} pt-0 pb-0 flex justify-center mb-4 w-full`}>
                                        <div className="bg-white px-14 w-full h-[65px] flex items-center overflow-hidden">
                                            <Barcode value={barcodeData.sn} format="CODE128" width={1.8} height={87} displayValue={false} />
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {/* OK button */}
                            <div className="mt-0 mb-5 text-center">
                                <p className="text-lg font-bold">OK</p>
                            </div>
                        </div>
                        {/* Android navigation bar */}
                        <div className={`flex justify-center space-x-24 mt-8 text-2xl ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                            <HiBars3 />
                            <IoRadioButtonOn />
                            <IoIosArrowBack />
                        </div>
                    </div>
                </div>
            );
        }
        
        // Original iOS-style frame (for EID option) (SINGLE)
        return (
            <div className="max-w-md mx-auto">
                {/* iOS phone frame */}
                <div className={`${isDarkMode ? 'bg-black' : 'bg-white'} rounded-none overflow-hidden border-6 ${isDarkMode ? 'border-black' : 'border-gray-200'} relative shadow-xl`}>
                    {/* Status bar */}
                    <div className={`${isDarkMode ? 'bg-black text-white' : 'bg-zinc-50 text-black'} py-1 px-4 flex justify-between items-center text-xs`}>
                        <div className="text-base font-semibold">{barcodeStaticTime}</div>
                        <div className="flex items-center space-x-1">
                            <span className="mt-1 text-lg text-gray-500">•••• </span>
                            <IoIosWifi className="text-xl"/>
                            <IoIosBatteryFull className="text-3xl"/>
                        </div>
                    </div>

                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-neutral-900' : 'bg-stone-300'} text-white text-center flex justify-center items-center ml-5 h-2 rounded-t-xl w-[90%]`}>
                            <p className="hidden">HELLO</p>
                        </div>
                    </div>

                    
                    {/* Cancel button */}
                    {/* <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-zinc-900 text-blue-500 border-zinc-800' : 'bg-white text-blue-600 border-white'} p-4 rounded-t-2xl text-left text-base shadow-sm  border-t-[0.05px] shadow-md`}>
                            {localization[language].cancel}
                        </div>
                    </div> */}

                    {/* Cancel button multiple */}
                    <div className={`${isDarkMode ? 'bg-black' : 'bg-zinc-50'}`}>
                        <div className={`${isDarkMode ? 'bg-zinc-900 text-blue-500 border-zinc-800' : 'bg-white text-blue-600 border-white'} p-4 rounded-t-2xl text-left text-base shadow-sm border-t-[0.05px] shadow-md`}>
                            {localization[language].cancel}
                        </div>
                    </div>
                    
                    {/* Device Info content */}
                    <div className={`${isDarkMode ? 'bg-zinc-900 text-white' : 'bg-white text-black'} mt-[-2px] px-4 pb-12 pt-4 flex flex-col items-center`}>
                        <h1 className="text-3xl font-bold mb-12 text-center">{localization[language].deviceInfo}</h1>
                        
                        {barcodeData.eid && (
                            <div className="mb-8 flex flex-col items-center">
                                <div className="flex text-center space-x-1 px-2">
                                    <p className="text-base mb-3">EID</p>
                                    <p className="text-base mb-3">{barcodeData.eid}</p>
                                </div>
                                <Barcode className="mt-4" value={barcodeData.eid} format="CODE128" width={1.2} height={40} displayValue={false} />
                            </div>
                        )}
                        
                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">IMEI1 {barcodeData.imei}</p>
                            <Barcode className="mt-3" value={barcodeData.imei} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>
                        
                        {barcodeData.imei2 && (
                            <div className="mb-8 flex flex-col items-center">
                                <p className="text-base mb-3">IMEI2 {barcodeData.imei2}</p>
                                <Barcode className="mt-3" value={barcodeData.imei2} format="CODE128" width={1.2} height={40} displayValue={false} />
                            </div>
                        )}
                        
                        <div className="mb-8 flex flex-col items-center">
                            <p className="text-base mb-3">MEID {barcodeData.meid}</p>
                            <Barcode className="mt-3" value={barcodeData.meid} format="CODE128" width={1.2} height={40} displayValue={false} />
                        </div>
                        
                        {barcodeData.sn && (
                            <div className="mb-8 flex flex-col items-center">
                                <p className="text-base mb-3">SN {barcodeData.sn}</p>
                                <div className={`${isDarkMode ? 'bg-white' : 'bg-gray-200'} p-2 flex justify-center mb-6`}>
                                    <Barcode value={barcodeData.sn} format="CODE128" width={1.2} height={50} displayValue={false} />
                                </div>
                            </div>
                        )}
                        
                        {/* Home indicator */}
                        <div className="flex justify-center mt-12">
                            <div className={`w-32 h-1 ${isDarkMode ? 'bg-gray-400' : 'bg-gray-300'} rounded-full mt-4`}></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="workspace-barcode-page mx-auto max-w-6xl space-y-5">
            <div className="workspace-page-heading flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div><p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">Device tools / Label production</p><h1>Barcode Generator</h1><p className="mt-2 text-sm text-slate-500">Create and export device labels using the identifier formats supported by your workspace.</p></div>
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">COIN <span className="text-sm tabular-nums">{coins}</span></div>
            </div>
            <div className="workspace-barcode-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-lg font-semibold">Generate barcode</h2>
                
                {/* Display error message if any */}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-4">
                        {error}
                    </div>
                )}
                
                <div className="flex space-x-2 my-4 text-xl">
                    <button 
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${view === "single" ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`} 
                        onClick={() => {
                            setView("single");
                            setGeneratedBarcode(false);
                        }}
                    >
                        Single
                    </button>
                    <button 
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${view === "multiple" ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`} 
                        onClick={() => {
                            setView("multiple");
                            setGeneratedBarcode(false);
                        }}
                    >
                        Multiple
                    </button>
                    <button 
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${view === "excel" ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`} 
                        onClick={() => {
                            setView("excel");
                            setGeneratedBarcode(false);
                        }}
                    >
                        Excel
                    </button>
                </div>

                {view === "single" ? (
                    <>
                        {!generatedBarcode ? (
                            <form className="max-w-3xl space-y-1 text-sm">
                                <label className="block">{localization[language].language} <span className="text-red-600">*</span></label>
                                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full border rounded p-2">
                                    {languages.map((lang) => (
                                        <option key={lang} value={lang}>{lang}</option>
                                    ))}
                                </select>
                                
                                <label className="block mt-4">{localization[language].imei} <span className="text-red-600">*</span></label>
                                <input type="text" value={imei} onChange={(e) => setImei(e.target.value)} className="w-full border rounded p-2" />
                                
                                <label className="block mt-4">{localization[language].imei2}</label>
                                <input type="text" value={imei2} onChange={(e) => setImei2(e.target.value)} className="w-full border rounded p-2" />
                                
                                {/* Identifier selection */}
                                <div className="mt-4">
                                    <label className="block font-semibold">{localization[language].chooseIdentifier} <span className="text-red-600">*</span></label>
                                    <div className="flex space-x-4 mb-4">
                                        <label className="inline-flex items-center">
                                            <input
                                                type="radio"
                                                value="eid"
                                                checked={selectedIdentifier === "eid"}
                                                onChange={() => setSelectedIdentifier("eid")}
                                                className="form-radio h-4 w-4 text-blue-600"
                                            />
                                            <span className="ml-2">EID</span>
                                        </label>
                                        <label className="inline-flex items-center">
                                            <input
                                                type="radio"
                                                value="sn"
                                                checked={selectedIdentifier === "sn"}
                                                onChange={() => setSelectedIdentifier("sn")}
                                                className="form-radio h-4 w-4 text-blue-600"
                                            />
                                            <span className="ml-2">SN</span>
                                        </label>
                                    </div>
                                </div>
                                
                                {selectedIdentifier === "eid" && (
                                    <>
                                        <label className="block mt-4">EID <span className="text-red-600">*</span></label>
                                        <div className="flex">
                                            <input type="text" value={eid} onChange={(e) => setEid(e.target.value)} className="w-full border rounded p-2" />
                                            <button type="button" className="ml-2 px-4 py-2 bg-blue-500 text-white rounded" onClick={generateEID}>{localization[language].generateAuto}</button>
                                        </div>
                                    </>
                                )}
                                {selectedIdentifier === "sn" && (
                                    <>
                                        <label className="block mt-4">SN <span className="text-red-600">*</span></label>
                                        <div className="flex">
                                            <input type="text" value={sn} onChange={(e) => setSn(e.target.value)} className="w-full border rounded p-2" />
                                            <button type="button" className="ml-2 px-4 py-2 bg-blue-500 text-white rounded" onClick={generateSN}>{localization[language].generateAuto}</button>
                                        </div>
                                    </>
                                )}
                                
                                <button 
                                    type="button" 
                                    className={`w-full mt-4 py-2 rounded ${
                                        coins > 0 ? "bg-green-600 text-white" : "bg-gray-400 text-gray-700 cursor-not-allowed"
                                    }`} 
                                    onClick={handleSubmit}
                                    disabled={coins <= 0}
                                >
                                    {coins > 0 ? localization[language].submit : localization[language].coinsNotEnough}
                                </button>
                            </form>
                        ) : (
                            <div className="mt-4">
                                <button 
                                    type="button" 
                                    className={`w-full py-2 rounded ${
                                        coins > 0 ? "bg-green-600 text-white" : "bg-gray-400 text-gray-700 cursor-not-allowed"
                                    }`} 
                                    onClick={handleSubmit}
                                    disabled={coins <= 0}
                                >
                                    {coins > 0 ? localization[language].generateNewBarcode : localization[language].coinsNotEnough}
                                </button>
                            </div>
                        )}
                    </>
                ) : view === "multiple" ? (
                    <MultipleBarcode />
                ) : (
                    <Excel />
                )}

                {generatedBarcode && (
                    <div className="mt-6">
                        <h3 className="text-lg font-semibold mb-4">Generated Barcode</h3>
                        
                        {/* Theme toggle - now works for both EID and SN */}
                        <div className="mb-4 flex items-center">
                            <span className="mr-2">Theme:</span>
                            <button 
                                className={`px-4 py-1 rounded-l ${displayTheme === "dark" ? "bg-gray-800 text-white" : "bg-gray-200 text-gray-800"}`}
                                onClick={() => setDisplayTheme("dark")}
                            >
                                Dark
                            </button>
                            <button 
                                className={`px-4 py-1 rounded-r ${displayTheme === "light" ? "bg-gray-800 text-white" : "bg-gray-200 text-gray-800"}`}
                                onClick={() => setDisplayTheme("light")}
                            >
                                Light
                            </button>
                        </div>
                        
                        {/* Phone frame container */}
                        <div ref={barcodeContainerRef}>
                            <PhoneFrameDisplay />
                        </div>
                        
                        <div className="mt-4 flex justify-center">
                            <button className="px-6 py-2 bg-green-500 text-white rounded" onClick={downloadBarcode}>
                                Download Barcode
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BarcodeGenerator;